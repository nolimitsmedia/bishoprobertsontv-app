package tv.ministry.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.SslErrorHandler;
import android.net.http.SslError;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

/**
 * Ministry TV app for Fire TV / Android TV.
 *
 * Shows the ministry's TV view (the website's #/tv page, BuildConfig.START_URL)
 * full screen. Everything else — sign-in with a code, rows of videos, the
 * protected Bunny player, remote-control navigation — is the website itself,
 * so site updates reach the app without a store update.
 *
 * Remote: the D-pad, OK and media keys go straight to the page. Back is sent
 * to the page as Escape (it goes back a screen there); on the TV home screen
 * Back closes the app.
 */
public class MainActivity extends Activity {

    private WebView web;
    private FrameLayout root;
    private View fullscreenView;
    private WebChromeClient.CustomViewCallback fullscreenCallback;
    private boolean showingOffline = false;
    private String allowedHost;
    private OnBackInvokedCallback backCallback;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        allowedHost = Uri.parse(BuildConfig.START_URL).getHost();

        root = new FrameLayout(this);
        root.setBackgroundColor(0xFF07060B);
        web = new WebView(this);
        web.setBackgroundColor(0xFF07060B);
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                 // sign-in is kept in local storage
        s.setMediaPlaybackRequiresUserGesture(false); // videos start when opened
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setUserAgentString(s.getUserAgentString()
                + " MinistryTVApp/" + BuildConfig.VERSION_NAME + " TV");

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(web, true); // the video player runs in a frame

        web.addJavascriptInterface(new Bridge(), "MinistryTVApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());

        // Back on Android 13+ (and always on Android 16) arrives through this
        // callback instead of onBackPressed().
        if (Build.VERSION.SDK_INT >= 33) {
            backCallback = this::handleBack;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
        }

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(BuildConfig.START_URL);
        web.requestFocus();
    }

    /** Small, harmless functions the page may call (window.MinistryTVApp). */
    private class Bridge {
        /** Keep the TV awake while a video plays (no screensaver mid-sermon). */
        @JavascriptInterface
        public void keepAwake(final boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        /** "Try again" on the offline screen. */
        @JavascriptInterface
        public void retry() {
            runOnUiThread(() -> {
                showingOffline = false;
                web.loadUrl(BuildConfig.START_URL);
            });
        }

        @JavascriptInterface
        public String version() {
            return BuildConfig.VERSION_NAME;
        }
    }

    private boolean isOurSite(Uri u) {
        return u != null && "https".equals(u.getScheme())
                && allowedHost != null && allowedHost.equalsIgnoreCase(u.getHost());
    }

    private class Client extends WebViewClient {
        // Stay on the ministry's own site; a TV usually has no browser to open
        // other links in, so those are ignored.
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (!request.isForMainFrame()) return false;
            return !isOurSite(request.getUrl());
        }

        @SuppressWarnings("deprecation")
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return !isOurSite(Uri.parse(url));
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap favicon) {
            if (url != null && url.startsWith("https://")) showingOffline = false;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) showOffline();
        }

        @SuppressWarnings("deprecation")
        @Override
        public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
            if (Build.VERSION.SDK_INT < 23) showOffline();
        }

        @Override
        public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
            handler.cancel(); // never load a page with a bad certificate
            if (error != null && isOurSite(Uri.parse(error.getUrl()))) showOffline();
        }
    }

    /** Full-screen video requested by the player. */
    private class Chrome extends WebChromeClient {
        @Override
        public void onShowCustomView(View view, CustomViewCallback callback) {
            if (fullscreenView != null) {
                callback.onCustomViewHidden();
                return;
            }
            fullscreenView = view;
            fullscreenCallback = callback;
            root.addView(view, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            web.setVisibility(View.GONE);
        }

        @Override
        public void onHideCustomView() {
            if (fullscreenView == null) return;
            root.removeView(fullscreenView);
            fullscreenView = null;
            if (fullscreenCallback != null) fullscreenCallback.onCustomViewHidden();
            fullscreenCallback = null;
            web.setVisibility(View.VISIBLE);
            web.requestFocus();
        }
    }

    private void showOffline() {
        if (showingOffline) return;
        showingOffline = true;
        String name = escape(getString(R.string.app_name));
        String html = "<!doctype html><html><head><meta charset='utf-8'>"
                + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<style>html,body{margin:0;height:100%;background:#07060b;color:#f5f3fa;"
                + "font-family:sans-serif;display:flex;align-items:center;justify-content:center;text-align:center}"
                + "h1{font-size:4vw;margin:0 0 1vw}p{font-size:2vw;color:#c9c3d6;margin:0 0 3vw}"
                + "button{font-size:2vw;font-weight:700;padding:1.2vw 3vw;border:0;border-radius:1vw;background:#fff;color:#0b0a10}"
                + "button:focus{outline:none;box-shadow:0 0 0 .4vw #fff,0 0 0 .8vw #7c3aed;transform:scale(1.05)}</style>"
                + "</head><body><div><h1>" + name + "</h1>"
                + "<p>We can't reach the internet right now.<br>Check the TV's connection, then try again.</p>"
                + "<button id='r' autofocus onclick='MinistryTVApp.retry()'>Try again</button></div>"
                + "<script>document.getElementById('r').focus();</script></body></html>";
        web.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
    }

    private static String escape(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }

    /** Back on Android 12 and older (Fire TV today). */
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        if (web == null) {
            finish();
            return;
        }
        if (fullscreenView != null) {
            new Chrome().onHideCustomView();
            return;
        }
        if (showingOffline) {
            finish();
            return;
        }
        // On the TV home screen Back closes the app; anywhere else the page
        // handles it (sign-in → home, player → saves your place and goes back).
        web.evaluateJavascript(
                "(function(){var h=location.hash||'';"
                        + "if(location.protocol!=='https:'||h===''||/^#\\/tv\\/?(\\?.*)?$/.test(h))return 'exit';"
                        + "window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));"
                        + "return 'handled';})()",
                value -> {
                    if (value == null || value.contains("exit")) finish();
                });
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.resumeTimers();
    }

    @Override
    protected void onPause() {
        // The page sees it is hidden and pauses the video (saving your place).
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (backCallback != null && Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
            backCallback = null;
        }
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
