package com.tcl55t6d.launcher

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.StatFs
import android.provider.Settings
import android.view.KeyEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    // Bundled offline dist/ served at root so /assets/* and /src/assets/images/* resolve cleanly
    private val localAssetsUrl = "https://appassets.androidplatform.net/index.html"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        hideSystemBars()

        webView = WebView(this)
        webView.setBackgroundColor(0xFF080A0F.toInt())
        webView.isFocusable = true
        webView.isFocusableInTouchMode = true

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        val ws: WebSettings = webView.settings
        ws.javaScriptEnabled = true
        ws.domStorageEnabled = true
        ws.databaseEnabled = true
        ws.mediaPlaybackRequiresUserGesture = false
        ws.allowFileAccess = false
        ws.allowContentAccess = true
        ws.cacheMode = WebSettings.LOAD_DEFAULT
        ws.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ) = assetLoader.shouldInterceptRequest(request.url)

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val url = request.url.toString()
                if (url.startsWith("https://appassets.androidplatform.net/")) {
                    return false
                }
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, request.url))
                    true
                } catch (_: Exception) {
                    false
                }
            }
        }

        webView.addJavascriptInterface(TclTvBridge(this), "TclTvBridge")

        setContentView(webView)
        webView.loadUrl(localAssetsUrl)
    }

    override fun onResume() {
        super.onResume()
        hideSystemBars()
        // Notify web UI to refresh live Wi-Fi / Bluetooth / Storage readout
        webView.evaluateJavascript("window.dispatchEvent(new Event('tcl-tv-status-refresh'));", null)
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            // Send Escape to the web dashboard so overlays/settings close cleanly instead of killing the launcher
            webView.evaluateJavascript(
                "window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));",
                null
            )
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    private fun hideSystemBars() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.let { controller ->
                controller.hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
                controller.systemBarsBehavior =
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_FULLSCREEN
                    or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                )
        }
    }

    private class TclTvBridge(private val context: Context) {

        @JavascriptInterface
        fun getDeviceStatus(): String {
            val json = JSONObject()
            try {
                val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
                val network = cm.activeNetwork
                val caps = cm.getNetworkCapabilities(network)
                val wifiConnected = caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true
                json.put("wifiEnabled", wifiConnected)

                if (wifiConnected) {
                    try {
                        val wm = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
                        @Suppress("DEPRECATION")
                        val rawSsid = wm.connectionInfo?.ssid?.replace("\"", "")
                        if (!rawSsid.isNullOrBlank() && rawSsid != "<unknown ssid>") {
                            json.put("wifiSsid", rawSsid)
                        }
                    } catch (_: Exception) {
                        // Location permission may restrict SSID on Android 10+
                    }
                }

                val btEnabled = try {
                    val bm = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
                    val adapter: BluetoothAdapter? = bm?.adapter
                    adapter?.isEnabled == true
                } catch (_: Exception) {
                    false
                }
                json.put("bluetoothEnabled", btEnabled)

                val stat = StatFs(Environment.getDataDirectory().path)
                val totalMb = (stat.blockCountLong * stat.blockSizeLong) / (1024L * 1024L)
                val freeMb = (stat.availableBlocksLong * stat.blockSizeLong) / (1024L * 1024L)
                json.put("totalStorageMb", totalMb)
                json.put("freeStorageMb", freeMb)
                json.put("deviceModel", "${Build.MANUFACTURER} ${Build.MODEL}")
            } catch (_: Exception) {
                json.put("wifiEnabled", false)
                json.put("bluetoothEnabled", false)
                json.put("totalStorageMb", 8500)
                json.put("freeStorageMb", 1800)
            }
            return json.toString()
        }

        @JavascriptInterface
        fun openSystemSettings(target: String): Boolean {
            val action = when (target) {
                "wifi" -> Settings.ACTION_WIFI_SETTINGS
                "bluetooth" -> Settings.ACTION_BLUETOOTH_SETTINGS
                "display" -> Settings.ACTION_DISPLAY_SETTINGS
                "sound" -> Settings.ACTION_SOUND_SETTINGS
                "storage" -> Settings.ACTION_INTERNAL_STORAGE_SETTINGS
                "apps" -> Settings.ACTION_APPLICATION_SETTINGS
                "accounts" -> Settings.ACTION_ADD_ACCOUNT
                "privacy" -> Settings.ACTION_PRIVACY_SETTINGS
                "accessibility" -> Settings.ACTION_ACCESSIBILITY_SETTINGS
                "language" -> Settings.ACTION_LOCALE_SETTINGS
                "datetime" -> Settings.ACTION_DATE_SETTINGS
                "keyboard" -> Settings.ACTION_INPUT_METHOD_SETTINGS
                "about" -> Settings.ACTION_DEVICE_INFO_SETTINGS
                "inputs" -> Settings.ACTION_DISPLAY_SETTINGS
                else -> Settings.ACTION_SETTINGS
            }
            return try {
                val intent = Intent(action).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
                context.startActivity(intent)
                true
            } catch (_: Exception) {
                try {
                    val fallback = Intent(Settings.ACTION_SETTINGS).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    context.startActivity(fallback)
                    true
                } catch (_: Exception) {
                    false
                }
            }
        }

        @JavascriptInterface
        fun launchApp(packageName: String): Boolean {
            val pm: PackageManager = context.packageManager
            val intent = pm.getLeanbackLaunchIntentForPackage(packageName)
                ?: pm.getLaunchIntentForPackage(packageName)
                ?: return false
            return try {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun getInstalledApps(): String {
            val result = JSONArray()
            val pm = context.packageManager
            val seen = HashSet<String>()

            val queries = listOf(
                Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LEANBACK_LAUNCHER),
                Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
            )
            for (query in queries) {
                val resolved = pm.queryIntentActivities(query, 0)
                for (info in resolved) {
                    val pkg = info.activityInfo.packageName
                    if (pkg == context.packageName || !seen.add(pkg)) continue
                    val obj = JSONObject()
                    obj.put("packageName", pkg)
                    obj.put("label", info.loadLabel(pm).toString())
                    result.put(obj)
                }
            }
            return result.toString()
        }

        @JavascriptInterface
        fun openUrlInSystemBrowser(url: String): Boolean {
            return try {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
                true
            } catch (_: Exception) {
                false
            }
        }
    }
}
