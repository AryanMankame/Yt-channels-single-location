package com.seniortv.remote.data

import android.content.Context
import androidx.room.*
import kotlinx.coroutines.flow.Flow

/** A TV channel. [number] is the Tata Play LCN. Null = not yet entered by the admin. */
@Entity(tableName = "channels")
data class ChannelEntity(
    @PrimaryKey val id: String,
    val nameEn: String,
    val nameHi: String? = null,
    val number: Int? = null,
    /** Absolute path of a logo file in app storage, or null for the generated placeholder. */
    val logoPath: String? = null,
    val language: String? = null,
    val description: String? = null,
    val active: Boolean = true,
    /** true only when an admin has confirmed the number against the real Tata Play list. */
    val verified: Boolean = false,
    val custom: Boolean = false,
)

@Entity(tableName = "genres")
data class GenreEntity(
    @PrimaryKey val id: String,
    val nameEn: String,
    val nameHi: String,
    val iconKey: String = "tv",
    val sortOrder: Int = 0,
    val active: Boolean = true,
    val custom: Boolean = false,
)

/** Many-to-many link. [position] is per genre, so a channel can sit at different places in different genres. */
@Entity(
    tableName = "channel_genres",
    primaryKeys = ["genreId", "channelId"],
    foreignKeys = [
        ForeignKey(GenreEntity::class, ["id"], ["genreId"], onDelete = ForeignKey.CASCADE),
        ForeignKey(ChannelEntity::class, ["id"], ["channelId"], onDelete = ForeignKey.CASCADE),
    ],
    indices = [Index("channelId")],
)
data class ChannelGenreEntity(val genreId: String, val channelId: String, val position: Int)

@Dao
interface CatalogDao {
    @Query("SELECT * FROM genres WHERE active = 1 ORDER BY sortOrder, nameEn")
    fun genres(): Flow<List<GenreEntity>>

    @Query("SELECT * FROM genres WHERE id = :id")
    suspend fun genre(id: String): GenreEntity?

    @Query("SELECT * FROM channels ORDER BY nameEn")
    fun allChannels(): Flow<List<ChannelEntity>>

    @Query("SELECT * FROM channels WHERE id = :id")
    suspend fun channel(id: String): ChannelEntity?

    @Query("SELECT * FROM channels WHERE id = :id")
    fun channelFlow(id: String): Flow<ChannelEntity?>

    @Query(
        "SELECT c.* FROM channels c JOIN channel_genres cg ON c.id = cg.channelId " +
            "WHERE cg.genreId = :genreId AND c.active = 1 ORDER BY cg.position, c.nameEn"
    )
    fun channelsInGenre(genreId: String): Flow<List<ChannelEntity>>

    /** Includes inactive ones; used by the admin editor. */
    @Query(
        "SELECT c.* FROM channels c JOIN channel_genres cg ON c.id = cg.channelId " +
            "WHERE cg.genreId = :genreId ORDER BY cg.position, c.nameEn"
    )
    fun channelsInGenreAdmin(genreId: String): Flow<List<ChannelEntity>>

    @Query("SELECT genreId FROM channel_genres WHERE channelId = :channelId")
    suspend fun genreIdsOf(channelId: String): List<String>

    @Query("SELECT COALESCE(MAX(position), -1) FROM channel_genres WHERE genreId = :genreId")
    suspend fun maxPosition(genreId: String): Int

    @Query("SELECT COUNT(*) FROM genres")
    suspend fun genreCount(): Int

    @Query("SELECT COALESCE(MAX(sortOrder), -1) FROM genres")
    suspend fun maxGenreOrder(): Int

    @Insert(onConflict = OnConflictStrategy.IGNORE) suspend fun insertGenreIfMissing(g: GenreEntity): Long
    @Insert(onConflict = OnConflictStrategy.IGNORE) suspend fun insertChannelIfMissing(c: ChannelEntity): Long
    @Insert(onConflict = OnConflictStrategy.IGNORE) suspend fun insertLinkIfMissing(l: ChannelGenreEntity): Long
    @Upsert suspend fun upsertChannel(c: ChannelEntity)
    @Upsert suspend fun upsertGenre(g: GenreEntity)
    @Query("UPDATE channel_genres SET position = :pos WHERE genreId = :genreId AND channelId = :channelId")
    suspend fun setPosition(genreId: String, channelId: String, pos: Int)
    @Query("DELETE FROM channel_genres WHERE genreId = :genreId AND channelId = :channelId")
    suspend fun deleteLink(genreId: String, channelId: String)
    @Query("DELETE FROM channels WHERE id = :id") suspend fun deleteChannel(id: String)
    @Query("DELETE FROM genres WHERE id = :id") suspend fun deleteGenre(id: String)
}

@Database(
    entities = [ChannelEntity::class, GenreEntity::class, ChannelGenreEntity::class],
    version = 1, exportSchema = false,
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun dao(): CatalogDao

    companion object {
        fun create(ctx: Context) =
            Room.databaseBuilder(ctx, AppDatabase::class.java, "catalog.db").build()
    }
}
