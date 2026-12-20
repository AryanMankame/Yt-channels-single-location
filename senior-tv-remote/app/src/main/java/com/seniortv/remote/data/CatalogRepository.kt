package com.seniortv.remote.data

import android.content.Context
import androidx.room.withTransaction
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.util.UUID

/**
 * Single access point for channels + genres (the "ChannelRepository" and "GenreRepository" of the
 * architecture doc live together because every operation spans both tables).
 */
class CatalogRepository(private val ctx: Context, private val db: AppDatabase) {
    private val dao = db.dao()

    val genres: Flow<List<GenreEntity>> = dao.genres()
    val allChannels: Flow<List<ChannelEntity>> = dao.allChannels()
    fun channelsIn(genreId: String) = dao.channelsInGenre(genreId)
    fun channelsInAdmin(genreId: String) = dao.channelsInGenreAdmin(genreId)
    fun channelFlow(id: String) = dao.channelFlow(id)
    suspend fun channel(id: String) = dao.channel(id)
    suspend fun genre(id: String) = dao.genre(id)
    suspend fun genreIdsOf(channelId: String) = dao.genreIdsOf(channelId)

    /**
     * Loads assets/catalog.json. Only INSERTs rows that do not exist yet (by id), so admin edits and
     * custom ordering are never overwritten when the bundled catalogue is extended in an app update.
     */
    suspend fun seedIfNeeded(lastSeededVersion: Int): Int = withContext(Dispatchers.IO) {
        val json = JSONObject(ctx.assets.open("catalog.json").bufferedReader().use { it.readText() })
        val version = json.getInt("catalogVersion")
        if (version <= lastSeededVersion) return@withContext lastSeededVersion
        db.withTransaction {
            val gs = json.getJSONArray("genres")
            for (i in 0 until gs.length()) {
                val g = gs.getJSONObject(i)
                dao.insertGenreIfMissing(
                    GenreEntity(g.getString("id"), g.getString("en"), g.getString("hi"), g.optString("icon", "tv"), g.getInt("order"))
                )
            }
            val cs = json.getJSONArray("channels")
            for (i in 0 until cs.length()) {
                val c = cs.getJSONObject(i)
                val id = c.getString("id")
                dao.insertChannelIfMissing(
                    ChannelEntity(
                        id = id, nameEn = c.getString("en"),
                        nameHi = c.optString("hi").takeIf { it.isNotBlank() && it != "null" },
                        number = if (c.isNull("number")) null else c.getInt("number"),
                        language = c.optString("language").takeIf { it.isNotBlank() },
                        verified = c.optBoolean("verified", false),
                    )
                )
                val gl = c.getJSONArray("genres")
                for (j in 0 until gl.length()) {
                    val gid = gl.getString(j)
                    dao.insertLinkIfMissing(ChannelGenreEntity(gid, id, dao.maxPosition(gid) + 1))
                }
            }
        }
        version
    }

    // ---- ordering (admin) ----
    suspend fun move(genreId: String, orderedIds: List<String>, channelId: String, delta: Int) {
        val from = orderedIds.indexOf(channelId); if (from < 0) return
        val to = (from + delta).coerceIn(0, orderedIds.lastIndex)
        if (to == from) return
        val m = orderedIds.toMutableList().apply { add(to, removeAt(from)) }
        writeOrder(genreId, m)
    }

    suspend fun moveToTop(genreId: String, orderedIds: List<String>, channelId: String) {
        writeOrder(genreId, listOf(channelId) + orderedIds.filter { it != channelId })
    }

    private suspend fun writeOrder(genreId: String, ids: List<String>) = db.withTransaction {
        ids.forEachIndexed { i, id -> dao.setPosition(genreId, id, i) }
    }

    // ---- channel editing (admin) ----
    suspend fun removeFromGenre(genreId: String, channelId: String) = dao.deleteLink(genreId, channelId)

    suspend fun addToGenre(genreId: String, channelId: String) {
        dao.insertLinkIfMissing(ChannelGenreEntity(genreId, channelId, dao.maxPosition(genreId) + 1))
    }

    /** Saves a channel and makes its genre membership exactly [genreIds] (new links go to the bottom). */
    suspend fun saveChannel(c: ChannelEntity, genreIds: Set<String>) = db.withTransaction {
        dao.upsertChannel(c)
        val current = dao.genreIdsOf(c.id).toSet()
        (current - genreIds).forEach { dao.deleteLink(it, c.id) }
        (genreIds - current).forEach { dao.insertLinkIfMissing(ChannelGenreEntity(it, c.id, dao.maxPosition(it) + 1)) }
    }

    suspend fun newCustomChannelId() = "custom_" + UUID.randomUUID().toString().take(8)

    suspend fun deleteChannel(id: String) = dao.deleteChannel(id)

    suspend fun createGenre(nameEn: String, nameHi: String): String {
        val id = "custom_" + UUID.randomUUID().toString().take(8)
        dao.upsertGenre(GenreEntity(id, nameEn, nameHi.ifBlank { nameEn }, "tv", dao.maxGenreOrder() + 1, custom = true))
        return id
    }

    suspend fun setGenreActive(g: GenreEntity, active: Boolean) = dao.upsertGenre(g.copy(active = active))
    suspend fun deleteGenre(id: String) = dao.deleteGenre(id)

    /** Copies a picked image into app-private storage so logos work offline. Returns the new path. */
    suspend fun importLogo(channelId: String, source: android.net.Uri): String = withContext(Dispatchers.IO) {
        val dir = File(ctx.filesDir, "logos").apply { mkdirs() }
        val out = File(dir, "$channelId-${System.currentTimeMillis()}.img")
        ctx.contentResolver.openInputStream(source)!!.use { i -> out.outputStream().use { i.copyTo(it) } }
        dao.channel(channelId)?.logoPath?.let { File(it).delete() }
        out.absolutePath
    }
}
