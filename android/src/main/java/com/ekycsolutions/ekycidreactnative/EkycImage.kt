package com.ekycsolutions.ekycidreactnative

import android.graphics.Bitmap
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.jni.ArrayBuffer
import expo.modules.kotlin.sharedobjects.SharedObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.ByteBuffer
import java.util.UUID

/**
 * A scanned JPEG image held natively. JS reads `.bytes` (ArrayBuffer over JSI) or `.uri`
 * (file written to the cache directory on first access).
 */
class EkycImage(
  appContext: AppContext,
  val jpeg: ByteArray,
  private val cacheDir: File
) : SharedObject(appContext) {
  private var file: File? = null

  fun arrayBuffer(): ArrayBuffer {
    val buffer = ByteBuffer.allocateDirect(jpeg.size)
    buffer.put(jpeg)
    buffer.flip()
    return ArrayBuffer(buffer)
  }

  @Synchronized
  fun uri(): String {
    val existing = file
    if (existing != null && existing.exists()) {
      return "file://${existing.absolutePath}"
    }
    val dir = File(cacheDir, "ekycid").apply { mkdirs() }
    val out = File(dir, "${UUID.randomUUID()}.jpg")
    out.writeBytes(jpeg)
    file = out
    return "file://${out.absolutePath}"
  }

  override fun sharedObjectDidRelease() {
    super.sharedObjectDidRelease()
    file?.delete()
    file = null
  }
}

/**
 * View events and function results are serialized maps, which cannot carry shared objects or
 * ArrayBuffers. Native code parks image bytes here and sends an id; the JS layer immediately
 * claims each id with `takeImage(id)`, which turns it into an [EkycImage].
 */
object EkycImageStore {
  private const val MAX_PENDING = 64
  private val pending = object : LinkedHashMap<String, ByteArray>() {
    override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, ByteArray>?): Boolean {
      return size > MAX_PENDING
    }
  }

  @Synchronized
  fun put(jpeg: ByteArray): String {
    val id = UUID.randomUUID().toString()
    pending[id] = jpeg
    return id
  }

  fun put(bitmap: Bitmap, quality: Int = 90): String {
    val stream = ByteArrayOutputStream()
    bitmap.compress(Bitmap.CompressFormat.JPEG, quality, stream)
    return put(stream.toByteArray())
  }

  @Synchronized
  fun take(id: String): ByteArray? = pending.remove(id)
}
