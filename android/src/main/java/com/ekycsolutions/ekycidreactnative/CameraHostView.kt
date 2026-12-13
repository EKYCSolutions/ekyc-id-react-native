package com.ekycsolutions.ekycidreactnative

import android.app.Activity
import android.content.Context
import android.view.View
import android.view.ViewGroup
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/** Hosts one EkycID SDK camera view that is created at `start()` time, after React mounted us. */
abstract class CameraHostView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {

  /**
   * The SDK's camera views bind CameraX to `context as LifecycleOwner` and call
   * `(context as Activity).runOnUiThread`, so they must be created with the Activity,
   * not this view's React context (the Flutter plugin passes the Activity too).
   */
  protected fun requireActivity(feature: String): Activity =
    appContext.currentActivity ?: throw IllegalStateException("$feature requires a foreground Activity")

  protected fun attachCamera(view: View) {
    view.layoutParams = LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    addView(view)
  }

  /** Set from JS; the module functions find this view by it (see ScannerViewRegistry). */
  var viewId: String? = null
    set(value) {
      field?.let { ScannerViewRegistry.unregister(it, this) }
      field = value
      value?.let {
        ScannerViewRegistry.register(it, this)
        if (isAttachedToWindow) ScannerViewRegistry.notifyMounted(it)
      }
    }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    viewId?.let {
      ScannerViewRegistry.register(it, this)
      ScannerViewRegistry.notifyMounted(it)
    }
  }

  abstract fun dispose()

  override fun onDetachedFromWindow() {
    super.onDetachedFromWindow()
    viewId?.let { ScannerViewRegistry.unregister(it, this) }
    dispose()
  }

  // React does not lay out native children added after mount, so do it here.
  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    for (i in 0 until childCount) {
      getChildAt(i).layout(0, 0, r - l, b - t)
    }
  }

  override fun requestLayout() {
    super.requestLayout()
    post {
      measure(
        MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
        MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY)
      )
      layout(left, top, right, bottom)
    }
  }
}
