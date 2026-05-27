package com.sentinel.sec

import android.app.Application

class SentinelApp : Application() {
    override fun onCreate() {
        super.onCreate()
        // Initialize global tracking and Hilt modules in production setups
    }
}
