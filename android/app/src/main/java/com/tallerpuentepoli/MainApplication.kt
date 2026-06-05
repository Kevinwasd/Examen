package com.tallerpuentepoli

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.tallerpuentepoli.ResourcesPackage
// 1. IMPORTA TU NUEVO PAQUETE SI ES NECESARIO
import com.tallerpuentepoli.DualStoragePackage

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          add(ResourcesPackage())
          // 2. AQUÍ AGREGAS EL NUEVO PAQUETE DEL EXAMEN
          add(DualStoragePackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }
}