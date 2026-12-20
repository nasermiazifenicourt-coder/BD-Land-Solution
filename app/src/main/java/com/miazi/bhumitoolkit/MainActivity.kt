package com.miazi.bhumitoolkit

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.JsResult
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
            webChromeClient = object : WebChromeClient() {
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
