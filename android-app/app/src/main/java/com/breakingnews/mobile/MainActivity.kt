package com.breakingnews.mobile

import android.app.Activity
import android.content.Intent
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.view.Gravity
import android.widget.*
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONArray

private data class NewsArticle(
    val id: String,
    val title: String,
    val summary: String,
    val body: String,
    val publisher: String,
    val publishedAt: String,
    val coverImage: String,
    val sourceUrl: String
)

class MainActivity : Activity() {
    private val red = Color.rgb(190, 24, 42)
    private val ink = Color.rgb(25, 29, 36)
    private val muted = Color.rgb(105, 112, 122)
    private val page = Color.rgb(246, 247, 249)
    private lateinit var content: LinearLayout
    private val supabaseUrl = "https://igdoxsmfkhhuldqulqfv.supabase.co"
    private val supabaseKey = "sb_publishable_MSIT5Kg7JoAh8ftnokC2gA_UdO7HJiX"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        showHome()
    }

    private fun base(selected: String) {
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(page) }
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(18, 16, 18, 16)
            setBackgroundColor(Color.WHITE)
        }
        header.addView(TextView(this).apply {
            text = "BREAKING NEWS"
            textSize = 22f
            setTextColor(red)
            setTypeface(null, Typeface.BOLD)
        }, LinearLayout.LayoutParams(0, -2, 1f))
        header.addView(TextView(this).apply {
            text = "⌕"; textSize = 31f; setTextColor(ink)
            setOnClickListener { showSearch() }
        })
        root.addView(header)

        val scroll = ScrollView(this)
        content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(16, 8, 16, 20) }
        scroll.addView(content)
        root.addView(scroll, LinearLayout.LayoutParams(-1, 0, 1f))

        val nav = LinearLayout(this).apply { gravity = Gravity.CENTER; setBackgroundColor(Color.WHITE); setPadding(3, 8, 3, 8) }
        listOf("Home", "Categories", "Following", "Saved", "Profile").forEach { item ->
            nav.addView(TextView(this).apply {
                text = item; textSize = 11f; gravity = Gravity.CENTER
                setTextColor(if (item == selected) red else muted)
                setPadding(3, 9, 3, 9)
                setOnClickListener {
                    when (item) {
                        "Home" -> showHome()
                        "Categories" -> showCategories()
                        "Following" -> showFollowing()
                        "Saved" -> showSaved()
                        else -> showProfile()
                    }
                }
            }, LinearLayout.LayoutParams(0, -2, 1f))
        }
        root.addView(nav)
        setContentView(root)
    }

    private fun heading(value: String) {
        content.addView(TextView(this).apply {
            text = value; textSize = 21f; setTextColor(ink)
            setTypeface(null, Typeface.BOLD); setPadding(0, 18, 0, 12)
        })
    }

    private fun message(value: String) {
        content.addView(TextView(this).apply {
            text = value; textSize = 14f; setTextColor(muted); setPadding(2, 10, 2, 18)
        })
    }

    private fun loadArticles(done: (List<NewsArticle>?, String?) -> Unit) {
        Thread {
            try {
                val endpoint = supabaseUrl +
                    "/rest/v1/articles?select=id,title,summary,content,cover_image,source_url,published_at,publishers(name)&status=eq.published&order=published_at.desc&limit=40"
                val conn = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"; connectTimeout = 15000; readTimeout = 20000
                    setRequestProperty("apikey", supabaseKey)
                    setRequestProperty("Authorization", "Bearer $supabaseKey")
                    setRequestProperty("Accept", "application/json")
                }
                val code = conn.responseCode
                val stream = if (code in 200..299) conn.inputStream else conn.errorStream
                val response = stream.bufferedReader().use { it.readText() }
                conn.disconnect()
                if (code !in 200..299) throw Exception("News service HTTP $code: ${response.take(160)}")
                val json = JSONArray(response)
                val parsed = ArrayList<NewsArticle>()
                for (i in 0 until json.length()) {
                    val obj = json.getJSONObject(i)
                    val pub = obj.optJSONObject("publishers")
                    parsed.add(NewsArticle(
                        obj.optString("id"),
                        obj.optString("title", "Untitled"),
                        obj.optString("summary"),
                        obj.optString("content"),
                        pub?.optString("name") ?: "BREAKING NEWS",
                        obj.optString("published_at"),
                        obj.optString("cover_image"),
                        obj.optString("source_url")
                    ))
                }
                runOnUiThread { done(parsed, null) }
            } catch (e: Exception) {
                runOnUiThread { done(null, e.message ?: "Could not load news") }
            }
        }.start()
    }

    private fun loadCover(url: String, target: ImageView) {
        if (url.isBlank()) { target.visibility = android.view.View.GONE; return }
        target.tag = url
        Thread {
            try {
                val conn = (URL(url).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 10000; readTimeout = 15000; instanceFollowRedirects = true
                }
                conn.inputStream.use { input ->
                    val bitmap = BitmapFactory.decodeStream(input)
                    runOnUiThread {
                        if (target.tag == url && bitmap != null) {
                            target.setImageBitmap(bitmap)
                            target.visibility = android.view.View.VISIBLE
                        }
                    }
                }
                conn.disconnect()
            } catch (_: Exception) { runOnUiThread { target.visibility = android.view.View.GONE } }
        }.start()
    }

    private fun imageView(height: Int): ImageView = ImageView(this).apply {
        layoutParams = LinearLayout.LayoutParams(-1, height)
        scaleType = ImageView.ScaleType.CENTER_CROP
        visibility = android.view.View.GONE
        background = GradientDrawable().apply {
            setColor(Color.rgb(232, 234, 238))
            cornerRadius = 12f
        }
    }

    private fun articleCard(a: NewsArticle, featured: Boolean = false) {
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(12, 12, 12, 13)
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = 14f
            }
            isClickable = true; isFocusable = true
            setOnClickListener { showArticle(a) }
        }
        val cover = imageView(if (featured) 205 else 155)
        box.addView(cover)
        loadCover(a.coverImage, cover)
        box.addView(TextView(this).apply {
            text = a.publisher.uppercase(); textSize = 10f; setTextColor(red)
            setTypeface(null, Typeface.BOLD); setPadding(0, 10, 0, 2)
        })
        box.addView(TextView(this).apply {
            text = a.title; textSize = if (featured) 21f else 18f
            setTextColor(ink); setTypeface(null, Typeface.BOLD); setPadding(0, 5, 0, 7)
        })
        if (a.summary.isNotBlank()) box.addView(TextView(this).apply {
            text = a.summary; textSize = 14f; setTextColor(muted); maxLines = if (featured) 4 else 3
        })
        box.addView(TextView(this).apply {
            text = a.publishedAt.replace("T", " ").take(16)
            textSize = 11f; setTextColor(muted); setPadding(0, 10, 0, 0)
        })
        content.addView(box, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = 13 })
    }

    private fun showHome() {
        base("Home")
        heading("Top stories")
        message("Loading the latest published news…")
        loadArticles { rows, error ->
            content.removeAllViews()
            if (rows == null) {
                heading("Top stories")
                message("Could not load news. Check your internet connection. $error")
                content.addView(Button(this).apply { text = "Try again"; setOnClickListener { showHome() } })
            } else if (rows.isEmpty()) {
                heading("Top stories"); message("No published stories are available yet.")
            } else {
                heading("Top stories")
                articleCard(rows.first(), true)
                if (rows.size > 1) heading("Latest news")
                rows.drop(1).forEach { articleCard(it) }
            }
        }
    }

    private fun showArticle(a: NewsArticle) {
        base("")
        val cover = imageView(225)
        content.addView(cover, LinearLayout.LayoutParams(-1, 225).apply { topMargin = 12 })
        loadCover(a.coverImage, cover)
        content.addView(TextView(this).apply {
            text = a.publisher.uppercase(); textSize = 11f; setTextColor(red)
            setTypeface(null, Typeface.BOLD); setPadding(0, 16, 0, 5)
        })
        content.addView(TextView(this).apply {
            text = a.title; textSize = 25f; setTextColor(ink)
            setTypeface(null, Typeface.BOLD); setPadding(0, 4, 0, 10)
        })
        content.addView(TextView(this).apply {
            text = a.publishedAt.replace("T", " ").take(16); textSize = 12f
            setTextColor(muted); setPadding(0, 0, 0, 14)
        })
        if (a.summary.isNotBlank()) content.addView(TextView(this).apply {
            text = a.summary; textSize = 17f; setTextColor(ink)
            setTypeface(null, Typeface.BOLD); setPadding(0, 4, 0, 16)
        })
        content.addView(TextView(this).apply {
            text = a.body.ifBlank { a.summary.ifBlank { "The full article text is not available." } }
            textSize = 16f; setTextColor(ink); setLineSpacing(7f, 1.08f); setPadding(0, 4, 0, 20)
        })
        if (a.sourceUrl.startsWith("https://")) content.addView(Button(this).apply {
            text = "Open original source"
            setOnClickListener {
                try { startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse(a.sourceUrl))) }
                catch (_: Exception) { Toast.makeText(this@MainActivity, "Could not open source link", Toast.LENGTH_SHORT).show() }
            }
        })
        content.addView(Button(this).apply {
            text = "Share article"
            setOnClickListener {
                val share = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, a.title + "\n\n" + a.summary + if (a.sourceUrl.isNotBlank()) "\n" + a.sourceUrl else "")
                }
                startActivity(Intent.createChooser(share, "Share news"))
            }
        })
        content.addView(Button(this).apply { text = "Back to news"; setOnClickListener { showHome() } })
    }

    private fun showCategories() {
        base("Categories"); heading("Explore categories")
        listOf("World", "Politics", "Business", "Technology", "Science", "Health", "Sports", "Entertainment").forEach { name ->
            content.addView(Button(this).apply { text = name; setOnClickListener { showCategory(name) } })
        }
    }

    private fun showCategory(name: String) {
        base("Categories"); heading(name); message("Loading stories…")
        loadArticles { rows, error ->
            content.removeAllViews(); heading(name)
            if (rows == null) message("Could not load stories: $error")
            else {
                val matches = rows.filter { (it.title + " " + it.summary).contains(name, ignoreCase = true) }
                if (matches.isEmpty()) message("No matching stories found.")
                else matches.forEach { articleCard(it) }
            }
        }
    }

    private fun showFollowing() { base("Following"); heading("Following"); message("Publisher following will be enabled after account sign-in is added.") }
    private fun showSaved() { base("Saved"); heading("Saved articles"); message("Saved articles will be synced after account sign-in is added.") }
    private fun showProfile() { base("Profile"); heading("Your account"); message("Account sign-in and personalized news are coming in the next stage.") }

    private fun showSearch() {
        base(""); heading("Search news")
        val input = EditText(this).apply { hint = "Search headlines or topics" }
        content.addView(input)
        content.addView(Button(this).apply {
            text = "Search"
            setOnClickListener {
                val query = input.text.toString().trim()
                if (query.isNotEmpty()) {
                    base(""); heading("Search results"); message("Searching…")
                    loadArticles { rows, error ->
                        content.removeAllViews(); heading("Search results")
                        if (rows == null) message("Search failed: $error")
                        else {
                            val matches = rows.filter { (it.title + " " + it.summary + " " + it.body).contains(query, ignoreCase = true) }
                            if (matches.isEmpty()) message("No matching stories found.")
                            else matches.forEach { articleCard(it) }
                        }
                    }
                }
            }
        })
    }
}
