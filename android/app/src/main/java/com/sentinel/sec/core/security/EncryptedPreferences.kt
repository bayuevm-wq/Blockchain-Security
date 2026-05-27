package com.sentinel.sec.core.security

import android.content.Context
import android.util.Base64

class EncryptedPreferences(context: Context) {
    private val sharedPrefs = context.getSharedPreferences("sentinel_secure_prefs", Context.MODE_PRIVATE)

    fun storeSecret(key: String, secret: String) {
        val (encrypted, iv) = KeystoreManager.encrypt(secret)
        val encryptedBase64 = Base64.encodeToString(encrypted, Base64.DEFAULT)
        val ivBase64 = Base64.encodeToString(iv, Base64.DEFAULT)
        
        sharedPrefs.edit()
            .putString("${key}_enc", encryptedBase64)
            .putString("${key}_iv", ivBase64)
            .apply()
    }

    fun getSecret(key: String): String? {
        val encryptedBase64 = sharedPrefs.getString("${key}_enc", null) ?: return null
        val ivBase64 = sharedPrefs.getString("${key}_iv", null) ?: return null

        return try {
            val encrypted = Base64.decode(encryptedBase64, Base64.DEFAULT)
            val iv = Base64.decode(ivBase64, Base64.DEFAULT)
            KeystoreManager.decrypt(encrypted, iv)
        } catch (e: Exception) {
            null
        }
    }

    fun clearSecret(key: String) {
        sharedPrefs.edit()
            .remove("${key}_enc")
            .remove("${key}_iv")
            .apply()
    }
}
