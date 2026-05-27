package com.sentinel.sec.core.database

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase

@Entity(tableName = "cached_scans")
data class ScanEntity(
    @PrimaryKey val id: String,
    val name: String,
    val address: String,
    val chainId: Int,
    val riskScore: Double,
    val status: String,
    val timestamp: String
)

@Dao
interface ScanDao {
    @Query("SELECT * FROM cached_scans ORDER BY timestamp DESC")
    suspend fun getAllScans(): List<ScanEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertScan(scan: ScanEntity)

    @Query("DELETE FROM cached_scans WHERE id = :scanId")
    suspend fun deleteScan(scanId: String)
}

@Database(entities = [ScanEntity::class], version = 1, exportSchema = false)
abstract class AppDatabase : RoomDatabase() {
    abstract fun scanDao(): ScanDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getDatabase(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "sentinel_sec_database"
                )
                    // In production, we pass an openHelper factory initialized with SQLCipher password
                    .fallbackToDestructiveMigration()
                    .build()
                INSTANCE = instance
                instance
            }
        }
    }
}
