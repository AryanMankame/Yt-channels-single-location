package com.seniortv.remote

import android.app.Application
import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import com.seniortv.remote.control.*
import com.seniortv.remote.data.*
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/** Manual dependency container (small app: no DI framework needed). */
class AppContainer(ctx: Context) {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    val settings = AppSettings(ctx)
    val secure = SecureStore(ctx)
    val catalog = CatalogRepository(ctx, AppDatabase.create(ctx))
    val tv = SamsungTvClient(settings, secure)
    val discovery = SamsungDiscovery(ctx, tv)
    val smartThings = SmartThingsClient(secure)
    val blasters = BlasterFactory(ctx)
    val stb: SetTopBoxControlManager = IrSetTopBox(settings, blasters)
    val devices = DeviceConnectionManager(settings, tv, discovery, smartThings, secure, stb)
    val tvControl: TvControlManager = tv

    init {
        scope.launch {
            val v = catalog.seedIfNeeded(settings.current().catalogVersion)
            settings.update { it.copy(catalogVersion = v) }
            devices.warmUp()
        }
        // Reconnect automatically whenever Wi-Fi comes back.
        val cm = ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        cm.registerDefaultNetworkCallback(object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) { scope.launch { devices.warmUp() } }
        })
    }
}

class App : Application() {
    lateinit var container: AppContainer
    override fun onCreate() { super.onCreate(); container = AppContainer(this) }
}
