package com.tallerpuentepoli

import android.content.res.Resources
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class ResourcesModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String {
        return "ResourcesModule"
    }

    @ReactMethod
    fun getThemeResources(promise: Promise) {
        try {
            val context = reactApplicationContext
            val res: Resources = context.resources
            val packageName = context.packageName

            // 1. Obtener el texto (saludo)
            val resIdSaludo = res.getIdentifier("saludo", "string", packageName)
            val saludo = if (resIdSaludo != 0) res.getString(resIdSaludo) else "Texto no encontrado"

            // 2. Obtener los colores
            val colorTxtId = res.getIdentifier("color_texto", "color", packageName)
            val colorBgId = res.getIdentifier("color_fondo", "color", packageName)

            val colorTxt = if (colorTxtId != 0) ContextCompat.getColor(context, colorTxtId) else 0x000000
            val colorBg = if (colorBgId != 0) ContextCompat.getColor(context, colorBgId) else 0xFFFFFF

            // 3. Convertir a Hexadecimal (#FFFFFF) para enviarlo a JavaScript
            val hexTxt = String.format("#%06X", 0xFFFFFF and colorTxt)
            val hexBg = String.format("#%06X", 0xFFFFFF and colorBg)

            // 4. Empaquetar y enviar por el puente
            val map = Arguments.createMap().apply {
                putString("saludo", saludo)
                putString("color_texto", hexTxt)
                putString("color_fondo", hexBg)
            }

            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("Error_ResourcesModule", e)
        }
    }
}