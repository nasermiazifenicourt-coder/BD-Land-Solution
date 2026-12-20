package com.miazi.bhumitoolkit

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.print.PrintAttributes
import android.print.PrintManager
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.JsResult
import android.webkit.ValueCallback
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader

class MainActivity : AppCompatActivity() {

    private lateinit var web: WebView
    private var pendingData: ByteArray? = null
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    private val saveLauncher = registerForActivityResult(ActivityResultContracts.CreateDocument("*/*")) { uri ->
        val data = pendingData; pendingData = null
        if (uri != null && data != null) {
            try {
                contentResolver.openOutputStream(uri)?.use { it.write(data) }
                Toast.makeText(this, "ফাইল সেভ হয়েছে", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                Toast.makeText(this, "সেভ করা গেল না", Toast.LENGTH_LONG).show()
            }
        }
    }

    private val chooserLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(r.resultCode, r.data))
        fileCallback = null
    }

    // ওয়েব পেজ থেকে ফাইল সেভ ও প্রিন্ট
    inner class Bridge {
        @JavascriptInterface
        fun save(name: String, mime: String, data: String, isBase64: Boolean) {
            val bytes = if (isBase64) Base64.decode(data, Base64.DEFAULT) else data.toByteArray(Charsets.UTF_8)
            runOnUiThread { pendingData = bytes; saveLauncher.launch(name) }
        }

        @JavascriptInterface
        fun print(title: String) {
            runOnUiThread {
                val pm = getSystemService(PRINT_SERVICE) as PrintManager
                pm.print(title, web.createPrintDocumentAdapter(title),
                    PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build())
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // অ্যাপের পেজ https://appassets.androidplatform.net/assets/ থেকে চলে,
        // তাই localStorage ঠিকমতো কাজ করে এবং ওয়েবসাইটের REST কলে CORS মেলে।
        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.setSupportZoom(false)
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView, request: WebResourceRequest
                ) = loader.shouldInterceptRequest(request.url)

                // নিজের পেজের বাইরের লিংক (রেজিস্টার, পাসওয়ার্ড রিসেট) ব্রাউজারে খোলে
                override fun shouldOverrideUrlLoading(
                    view: WebView, request: WebResourceRequest
                ): Boolean {
                    val u: Uri = request.url
                    if (u.host == "appassets.androidplatform.net") return false
                    startActivity(Intent(Intent.ACTION_VIEW, u))
                    return true
                }
            }
            addJavascriptInterface(Bridge(), "AndroidBridge")
            webChromeClient = object : WebChromeClient() {
                // ছবি বাছাইয়ের জন্য ফাইল চুজার
                override fun onShowFileChooser(
                    view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams
                ): Boolean {
                    fileCallback?.onReceiveValue(null)
                    fileCallback = callback
                    return try {
                        chooserLauncher.launch(params.createIntent()); true
                    } catch (e: Exception) {
                        fileCallback = null; callback.onReceiveValue(null); false
                    }
                }

                // লগআউটের confirm() ডায়ালগ
                override fun onJsConfirm(
                    view: WebView, url: String, message: String, result: JsResult
                ): Boolean {
                    AlertDialog.Builder(this@MainActivity)
                        .setMessage(message)
                        .setPositiveButton("হ্যাঁ") { _, _ -> result.confirm() }
                        .setNegativeButton("না") { _, _ -> result.cancel() }
                        .setOnCancelListener { result.cancel() }
                        .show()
                    return true
                }

                override fun onJsAlert(
                    view: WebView, url: String, message: String, result: JsResult
                ): Boolean {
                    AlertDialog.Builder(this@MainActivity)
                        .setMessage(message)
                        .setPositiveButton("ঠিক আছে") { _, _ -> result.confirm() }
                        .setOnCancelListener { result.confirm() }
                        .show()
                    return true
                }
            }
        }
        setContentView(web)

        // ব্যাক চাপলে টুলের ভেতর থেকে হোমে ফেরে; হোমে থাকলে অ্যাপ বন্ধ
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript(
                    "(function(){var b=document.querySelector('.back');if(b){b.click();return 'back'}return 'exit'})()"
                ) { r ->
                    if (r == null || r.contains("exit")) {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                    }
                }
            }
        })

        if (savedInstanceState == null) {
            web.loadUrl("https://appassets.androidplatform.net/assets/index.html")
        } else {
            web.restoreState(savedInstanceState)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onDestroy() {
        web.destroy()
        super.onDestroy()
    }
}
