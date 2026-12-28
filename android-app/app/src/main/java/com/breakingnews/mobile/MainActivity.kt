package com.breakingnews.mobile

import android.app.Activity
import android.os.Bundle
import android.graphics.Color
import android.view.Gravity
import android.view.View
import android.widget.*

class MainActivity : Activity() {
    private val red = Color.rgb(205, 25, 38)
    private val ink = Color.rgb(28, 31, 38)
    private val muted = Color.rgb(112, 118, 128)
    private lateinit var content: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        showHome()
    }

    private fun base(title: String) {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(247, 248, 250))
        }
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(18, 18, 18, 18)
            setBackgroundColor(Color.WHITE)
        }
        header.addView(TextView(this).apply {
            text = "BREAKING NEWS"
            textSize = 21f
            setTextColor(red)
            setTypeface(null, android.graphics.Typeface.BOLD)
        }, LinearLayout.LayoutParams(0, -2, 1f))
        header.addView(TextView(this).apply {
            text = "⌕"
            textSize = 30f
            setTextColor(ink)
            setOnClickListener { showSearch() }
        })
        root.addView(header)
        val scroll = ScrollView(this)
        content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(16, 14, 16, 18)
        }
        scroll.addView(content)
        root.addView(scroll, LinearLayout.LayoutParams(-1, 0, 1f))
        val nav = LinearLayout(this).apply {
            gravity = Gravity.CENTER
            setBackgroundColor(Color.WHITE)
            setPadding(4, 10, 4, 10)
        }
        listOf("Home", "Categories", "Following", "Saved", "Profile").forEach { item ->
            nav.addView(TextView(this).apply {
                text = item
                textSize = 11f
                gravity = Gravity.CENTER
                setTextColor(if (item == title) red else muted)
                setPadding(5, 8, 5, 8)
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

    private fun heading(text: String) {
        content.addView(TextView(this).apply {
            this.text = text
            textSize = 19f
            setTextColor(ink)
            setTypeface(null, android.graphics.Typeface.BOLD)
            setPadding(0, 18, 0, 10)
        })
    }

    private fun card(label: String, headline: String, publisher: String, description: String = "") {
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(15, 14, 15, 14)
            setBackgroundColor(Color.WHITE)
        }
        box.addView(TextView(this).apply {
            text = label.uppercase()
            textSize = 10f
            setTextColor(red)
            setTypeface(null, android.graphics.Typeface.BOLD)
        })
        box.addView(TextView(this).apply {
            text = headline
            textSize = 18f
            setTextColor(ink)
            setTypeface(null, android.graphics.Typeface.BOLD)
            setPadding(0, 7, 0, 6)
        })
        if (description.isNotBlank()) box.addView(TextView(this).apply {
            text = description
            textSize = 13f
            setTextColor(muted)
        })
        box.addView(TextView(this).apply {
            text = "$publisher  •  Demo story"
            textSize = 11f
            setTextColor(muted)
            setPadding(0, 10, 0, 0)
        })
        val lp = LinearLayout.LayoutParams(-1, -2)
        lp.bottomMargin = 10
        content.addView(box, lp)
    }

    private fun showHome() {
        base("Home")
        heading("Top stories")
        card("World", "Your trusted source for the stories shaping the world", "BREAKING NEWS", "A clean, modern place to follow important developments.")
        heading("Latest news")
        card("Technology", "Technology and innovation: the latest developments", "BREAKING NEWS")
        card("Business", "Markets, business and the global economy", "BREAKING NEWS")
        card("Science", "Discoveries and research from around the world", "BREAKING NEWS")
        content.addView(TextView(this).apply {
            text = "Demo content — live news connection will be added next."
            textSize = 12f
            setTextColor(muted)
            setPadding(2, 8, 2, 20)
        })
    }

    private fun showCategories() {
        base("Categories")
        heading("Explore categories")
        listOf("World", "Politics", "Business", "Technology", "Science", "Health", "Sports", "Entertainment").forEach {
            card("Category", it, "Explore stories")
        }
    }

    private fun showFollowing() {
        base("Following")
        heading("Following")
        card("Publishers", "Follow trusted news publishers", "Manage your sources", "Publisher discovery and follow controls will connect to your account.")
        listOf("BBC News", "Reuters", "Associated Press", "Al Jazeera", "CNN", "France 24").forEach {
            card("Publisher", it, "Publisher directory preview")
        }
    }

    private fun showSaved() {
        base("Saved")
        heading("Saved articles")
        card("Reading list", "Your saved stories will appear here", "BREAKING NEWS", "Sign in and save an article to build your reading list.")
    }

    private fun showProfile() {
        base("Profile")
        heading("Your account")
        card("Account", "Sign in to personalize your news", "BREAKING NEWS", "Your followed categories, publishers and saved stories can sync across devices.")
    }

    private fun showSearch() {
        base("")
        heading("Search news")
        val input = EditText(this).apply { hint = "Search headlines, topics or publishers" }
        content.addView(input)
        content.addView(Button(this).apply {
            text = "Search"
            setOnClickListener {
                val q = input.text.toString().trim()
                if (q.isNotEmpty()) {
                    content.addView(TextView(this@MainActivity).apply {
                        text = "Search is ready for backend connection: $q"
                        setTextColor(ink)
                        setPadding(0, 16, 0, 0)
                    })
                }
            }
        })
    }
}
