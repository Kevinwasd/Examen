package com.tallerpuentepoli

import android.content.Context
import android.content.SharedPreferences
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.content.ContentValues
import android.util.Log
import com.facebook.react.bridge.*
import org.json.JSONArray
import org.json.JSONObject

// Implementación de SQLite Nativo (SQL) [cite: 14, 16]
class SQLiteHelper(context: Context) : SQLiteOpenHelper(context, "AppDatabase.db", null, 1) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL("CREATE TABLE items (id TEXT PRIMARY KEY, title TEXT, subtitle TEXT)")
        Log.d("DualStorage", "DEBUG: Tabla SQL creada exitosamente")
    }
    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {}
}

class DualStorageModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    private val dbHelper = SQLiteHelper(reactContext)
    // Implementación NoSQL basada en SharedPreferences/JSON [cite: 18, 20]
    private val sharedPref: SharedPreferences = reactContext.getSharedPreferences("NoSQL_JSON_Store", Context.MODE_PRIVATE)

    override fun getName(): String = "DualStorage"

    @ReactMethod
    fun saveItem(dbType: String, id: String, title: String, subtitle: String, promise: Promise) {
        try {
            if (dbType == "SQL") {
                val db = dbHelper.writableDatabase
                val values = ContentValues().apply {
                    put("id", id)
                    put("title", title)
                    put("subtitle", subtitle)
                }
                db.insertWithOnConflict("items", null, values, SQLiteDatabase.CONFLICT_REPLACE)
                Log.i("DualStorage", "INFO: Inserción SQL exitosa -> ID: $id") // Log estructurado
            } else {
                // Lógica NoSQL (JSON)
                val currentJson = sharedPref.getString("items_collection", "[]")
                val array = JSONArray(currentJson)
                val newItem = JSONObject().apply {
                    put("id", id)
                    put("title", title)
                    put("subtitle", subtitle)
                }
                array.put(newItem)
                sharedPref.edit().putString("items_collection", array.toString()).apply()
                Log.i("DualStorage", "INFO: Inserción NoSQL exitosa -> Colección JSON actualizada") // Log estructurado
            }
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e("DualStorage", "ERROR: Fallo al guardar en $dbType", e) // Log de Error
            promise.reject("SAVE_ERROR", e)
        }
    }

    @ReactMethod
    fun getItems(dbType: String, promise: Promise) {
        try {
            val resultList = Arguments.createArray()

            if (dbType == "SQL") {
                val db = dbHelper.readableDatabase
                val cursor = db.rawQuery("SELECT * FROM items", null)
                while (cursor.moveToNext()) {
                    val map = Arguments.createMap()
                    map.putString("id", cursor.getString(0))
                    map.putString("title", cursor.getString(1))
                    map.putString("subtitle", cursor.getString(2))
                    resultList.pushMap(map)
                }
                cursor.close()
                Log.d("DualStorage", "DEBUG: Lectura SQL completada")
            } else {
                val currentJson = sharedPref.getString("items_collection", "[]")
                val array = JSONArray(currentJson)
                for (i in 0 until array.length()) {
                    val obj = array.getJSONObject(i)
                    val map = Arguments.createMap()
                    map.putString("id", obj.getString("id"))
                    map.putString("title", obj.getString("title"))
                    map.putString("subtitle", obj.getString("subtitle"))
                    resultList.pushMap(map)
                }
                Log.d("DualStorage", "DEBUG: Lectura NoSQL completada")
            }
            promise.resolve(resultList)
        } catch (e: Exception) {
            Log.e("DualStorage", "ERROR: Fallo al leer de $dbType", e)
            promise.reject("READ_ERROR", e)
        }
    }

    @ReactMethod
    fun deleteItem(dbType: String, id: String, promise: Promise) {
        try {
            if (dbType == "SQL") {
                dbHelper.writableDatabase.delete("items", "id=?", arrayOf(id))
                Log.i("DualStorage", "INFO: Elemento eliminado en SQL -> ID: $id")
            } else {
                val array = JSONArray(sharedPref.getString("items_collection", "[]"))
                val newArray = JSONArray()
                for (i in 0 until array.length()) {
                    if (array.getJSONObject(i).getString("id") != id) {
                        newArray.put(array.getJSONObject(i))
                    }
                }
                sharedPref.edit().putString("items_collection", newArray.toString()).apply()
                Log.i("DualStorage", "INFO: Elemento eliminado en NoSQL -> ID: $id")
            }
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e("DualStorage", "ERROR: Fallo al eliminar en $dbType", e)
            promise.reject("DELETE_ERROR", e)
        }
    }
}