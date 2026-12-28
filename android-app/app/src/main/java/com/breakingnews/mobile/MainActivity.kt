package com.breakingnews.mobile

import android.app.Activity
import android.os.Bundle
import android.graphics.Color
import android.view.Gravity
import android.widget.*
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL

private data class NewsArticle(val id: String, val title: String, val summary: String, val body: String, val publisher: String, val publishedAt: String)

class MainActivity : Activity() {
    private val red = Color.rgb(205, 25, 38)
    private val ink = Color.rgb(28, 31, 38)
    private val muted = Color.rgb(112, 118, 128)
    private lateinit var content: LinearLayout
    private val supabaseUrl = "https://igdoxsmfkhhuldqulqfv.supabase.co"
    private val supabaseKey = "sb_publishable_MSIT5Kg7JoAh8ftnokC2gA_UdO7HJiX"

    override fun onCreate(savedInstanceState: Bundle?) { super.onCreate(savedInstanceState); showHome() }

    private fun base(title: String) {
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(Color.rgb(247,248,250)) }
        val header = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(18,18,18,18); setBackgroundColor(Color.WHITE) }
        header.addView(TextView(this).apply { text = "BREAKING NEWS"; textSize = 21f; setTextColor(red); setTypeface(null, android.graphics.Typeface.BOLD) }, LinearLayout.LayoutParams(0,-2,1f))
        header.addView(TextView(this).apply { text = "⌕"; textSize = 30f; setTextColor(ink); setOnClickListener { showSearch() } })
        root.addView(header)
        val scroll = ScrollView(this)
        content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(16,14,16,18) }
        scroll.addView(content)
        root.addView(scroll, LinearLayout.LayoutParams(-1,0,1f))
        val nav = LinearLayout(this).apply { gravity = Gravity.CENTER; setBackgroundColor(Color.WHITE); setPadding(4,10,4,10) }
        listOf("Home","Categories","Following","Saved","Profile").forEach { item ->
            nav.addView(TextView(this).apply {
                text = item; textSize = 11f; gravity = Gravity.CENTER; setTextColor(if (item == title) red else muted); setPadding(5,8,5,8)
                setOnClickListener { when(item) { "Home" -> showHome(); "Categories" -> showCategories(); "Following" -> showFollowing(); "Saved" -> showSaved(); else -> showProfile() } }
            }, LinearLayout.LayoutParams(0,-2,1f))
        }
        root.addView(nav); setContentView(root)
    }

    private fun heading(value: String) {
        content.addView(TextView(this).apply { text = value; textSize = 19f; setTextColor(ink); setTypeface(null,android.graphics.Typeface.BOLD); setPadding(0,18,0,10) })
    }

    private fun message(value: String) {
        content.addView(TextView(this).apply { text = value; textSize = 13f; setTextColor(muted); setPadding(2,10,2,18) })
    }

    private fun loadArticles(done: (List<NewsArticle>?, String?) -> Unit) {
        Thread {
            try {
                val endpoint = supabaseUrl + "/rest/v1/articles?select=id,title,summary,content,published_at,publishers(name)&status=eq.published&order=published_at.desc&limit=30"
                val conn = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"; connectTimeout = 15000; readTimeout = 15000
                    setRequestProperty("apikey", supabaseKey); setRequestProperty("Authorization", "Bearer " + supabaseKey); setRequestProperty("Accept","application/json")
                }
                val code = conn.responseCode
                val stream = if (code in 200..299) conn.inputStream else conn.errorStream
                val response = stream.bufferedReader().use { it.readText() }; conn.disconnect()
                if (code !in 200..299) throw Exception("News service returned HTTP " + code + ": " + response.take(180))
                val json = JSONArray(response); val parsed = ArrayList<NewsArticle>()
                for (i in 0 until json.length()) {
                    val obj = json.getJSONObject(i); val pub = obj.optJSONObject("publishers")
                    parsed.add(NewsArticle(obj.optString("id"),obj.optString("title","Untitled"),obj.optString("summary"),obj.optString("content"),pub?.optString("name") ?: "BREAKING NEWS",obj.optString("published_at")))
                }
                runOnUiThread { done(parsed,null) }
            } catch(e: Exception) { runOnUiThread { done(null,e.message ?: "Could not load news") } }
        }.start()
    }

    private fun articleCard(a: NewsArticle) {
        val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(15,14,15,14); setBackgroundColor(Color.WHITE); isClickable = true; isFocusable = true; setOnClickListener { showArticle(a) } }
        box.addView(TextView(this).apply { text = a.publisher.uppercase(); textSize = 10f; setTextColor(red); setTypeface(null,android.graphics.Typeface.BOLD) })
        box.addView(TextView(this).apply { text = a.title; textSize = 18f; setTextColor(ink); setTypeface(null,android.graphics.Typeface.BOLD); setPadding(0,7,0,6) })
        if (a.summary.isNotBlank()) box.addView(TextView(this).apply { text = a.summary; textSize = 13f; setTextColor(muted) })
        box.addView(TextView(this).apply { text = a.publishedAt.replace("T"," ").take(16); textSize = 11f; setTextColor(muted); setPadding(0,10,0,0) })
        content.addView(box,LinearLayout.LayoutParams(-1,-2).apply { bottomMargin = 10 })
    }

    private fun showHome() {
        base("Home"); heading("Latest news"); message("Loading published stories…")
        loadArticles { rows, error ->
            content.removeAllViews(); heading("Top stories")
            if (rows == null) {
                message("Could not load news. Check internet and retry. " + error)
                content.addView(Button(this).apply { text = "Retry"; setOnClickListener { showHome() } })
            } else if (rows.isEmpty()) message("No published stories are available yet.")
            else { rows.take(5).forEach { articleCard(it) }; heading("Latest news"); rows.drop(5).forEach { articleCard(it) } }
        }
    }

    private fun showArticle(a: NewsArticle) {
        base(""); heading(a.title); message(a.publisher + " • " + a.publishedAt.replace("T"," ").take(16))
        if (a.summary.isNotBlank()) content.addView(TextView(this).apply { text = a.summary; textSize = 16f; setTextColor(ink); setTypeface(null,android.graphics.Typeface.BOLD); setPadding(0,8,0,14) })
        content.addView(TextView(this).apply { text = a.body.ifBlank { a.summary }; textSize = 16f; setTextColor(ink); setLineSpacing(6f,1f); setPadding(0,8,0,20) })
        content.addView(Button(this).apply { text = "Back to news"; setOnClickListener { showHome() } })
    }

    private fun showCategories() {
        base("Categories"); heading("Explore categories")
        listOf("World","Politics","Business","Technology","Science","Health","Sports","Entertainment").forEach { name ->
            content.addView(Button(this).apply { text = name; setOnClickListener { showCategory(name) } })
        }
    }

    private fun showCategory(name: String) {
        base("Categories"); heading(name); message("Matching published stories")
        loadArticles { rows, error ->
            content.removeAllViews(); heading(name)
            if (rows == null) message("Could not load stories: " + error)
            else {
                val matches = rows.filter { (it.title + " " + it.summary).contains(name,ignoreCase=true) }
                if (matches.isEmpty()) message("No matching stories found.")
                else matches.forEach { articleCard(it) }
            }
        }
    }

    private fun showFollowing() { base("Following"); heading("Following"); message("Publisher follow controls will connect to your signed-in Supabase account in the next stage.") }
    private fun showSaved() { base("Saved"); heading("Saved articles"); message("Cloud-synced bookmarks will be connected after account sign-in.") }
    private fun showProfile() { base("Profile"); heading("Your account"); message("Account sign-in and personalized following are coming next.") }

    private fun showSearch() {
        base(""); heading("Search news")
        val input = EditText(this).apply { hint = "Search headlines or topics" }; content.addView(input)
        content.addView(Button(this).apply {
            text = "Search"
            setOnClickListener {
                val query = input.text.toString().trim()
                if (query.isNotEmpty()) {
                    base(""); heading("Search results"); message("Searching published stories…")
                    loadArticles { rows, error ->
                        content.removeAllViews(); heading("Search results")
                        if (rows == null) message("Search failed: " + error)
                        else {
                            val matches = rows.filter { (it.title + " " + it.summary + " " + it.body).contains(query,ignoreCase=true) }
                            if (matches.isEmpty()) message("No matching stories found.")
                            else matches.forEach { articleCard(it) }
                        }
                    }
                }
            }
        })
    }
}
