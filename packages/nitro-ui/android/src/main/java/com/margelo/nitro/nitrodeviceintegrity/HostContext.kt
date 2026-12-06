package com.margelo.nitro.nitrodeviceintegrity

import android.content.Context
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.NitroActivityInitializer

/** The only place that reads the host's application context. NitroUI calls onCreate before JavaScript starts. */
object HostContext : NitroActivityInitializer {
    @Volatile private var context: Context? = null

    override fun onCreate(activity: NitroActivity) {
        initialize(activity)
    }

    /** Hosts that start JavaScript outside NitroActivity call this first. */
    fun initialize(context: Context) {
        this.context = context.applicationContext
    }

    val applicationContext: Context
        get() =
            context
                ?: throw IllegalStateException(
                    "NitroDeviceIntegrity has no application context. Add com.margelo.nitro.nitrodeviceintegrity.HostContext " +
                        "as nitroUI.android.activityInitializer and run `nitro-ui prepare`, or call HostContext.initialize(context) " +
                        "before JavaScript starts."
                )
}
