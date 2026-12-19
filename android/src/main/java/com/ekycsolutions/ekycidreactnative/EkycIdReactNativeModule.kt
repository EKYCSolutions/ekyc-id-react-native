package com.ekycsolutions.ekycidreactnative

import android.Manifest
import com.ekycsolutions.ekycid.EkycID
import com.ekycsolutions.ekycid.core.utils.ImageUtils
import com.ekycsolutions.ekycid.documentscanner.DocumentDetection
import com.ekycsolutions.ekycid.facescanner.FaceCaptureDetection
import expo.modules.interfaces.permissions.Permissions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ImageNotFoundException(id: String) :
  CodedException("No pending EkycID image with id '$id' (it was already taken or evicted)")

class DetectorNotInitializedException(name: String) :
  CodedException("$name is not initialized. Call initialize() first.")

/**
 * Core module: SDK initialization, the EkycImage shared object, and the stateless detectors
 * (ports of ekyc-id-flutter's FlutterDocumentDetection / FlutterFaceDetection).
 */
class EkycIdReactNativeModule : Module() {
  private var documentDetection: DocumentDetection? = null
  private var faceDetection: FaceCaptureDetection? = null

  private val context
    get() = requireNotNull(appContext.reactContext) { "React context is not available" }

  override fun definition() = ModuleDefinition {
    Name("EkycIdReactNative")

    OnCreate {
      // Loads OpenCV and copies model assets; same call as EkycIdFlutterPlugin.onAttachedToEngine.
      EkycID.initialize(context.applicationContext)
    }

    OnDestroy {
      documentDetection?.dispose()
      faceDetection?.dispose()
      documentDetection = null
      faceDetection = null
    }

    Class("EkycImage", EkycImage::class) {
      // Required on Android for SharedObject classes (checked when the module loads).
      Constructor { bytes: ByteArray -> EkycImage(appContext, bytes, appContext.cacheDirectory) }
      Property("bytes") { ref: EkycImage -> ref.arrayBuffer() }
      Property("uri") { ref: EkycImage -> ref.uri() }
      Property("size") { ref: EkycImage -> ref.jpeg.size }
    }

    // Camera permission (the SDK declares CAMERA in its manifest but never requests it at runtime).
    AsyncFunction("getCameraPermissionsAsync") { promise: Promise ->
      Permissions.getPermissionsWithPermissionsManager(appContext.permissions, promise, Manifest.permission.CAMERA)
    }

    AsyncFunction("requestCameraPermissionsAsync") { promise: Promise ->
      Permissions.askForPermissionsWithPermissionsManager(appContext.permissions, promise, Manifest.permission.CAMERA)
    }

    Function("takeImage") { id: String ->
      val jpeg = EkycImageStore.take(id) ?: throw ImageNotFoundException(id)
      EkycImage(appContext, jpeg, appContext.cacheDirectory)
    }

    // Wraps caller-provided JPEG/PNG bytes so they get a file URI (e.g. for multipart uploads).
    Function("createImage") { bytes: ByteArray ->
      EkycImage(appContext, bytes, appContext.cacheDirectory)
    }

    // DocumentDetection

    AsyncFunction("documentDetectionInitialize") { options: Map<String, Any?> ->
      documentDetection?.dispose()
      documentDetection = DocumentDetection(context, documentScannerCameraOptions(options))
    }

    AsyncFunction("documentDetectionSetWhiteList") { whiteList: List<String> ->
      val detector = documentDetection ?: throw DetectorNotInitializedException("DocumentDetection")
      detector.setWhiteList(ArrayList(whiteList.map { objectType(it) }))
    }

    AsyncFunction("documentDetectionDetect") { image: ByteArray ->
      val detector = documentDetection ?: throw DetectorNotInitializedException("DocumentDetection")
      // Same 90° rotation the Flutter plugin applies before detect().
      val bitmap = ImageUtils.rotateBitmap(ImageUtils.byteArrayToBitmap2(image), 90)
      documentScannerResultToMap(context, detector.detect(bitmap))
    }

    AsyncFunction("documentDetectionDetectWarped") { image: ByteArray ->
      val detector = documentDetection ?: throw DetectorNotInitializedException("DocumentDetection")
      documentScannerResultToMap(context, detector.detectWarped(ImageUtils.byteArrayToBitmap2(image)))
    }

    AsyncFunction("documentDetectionDispose") {
      documentDetection?.dispose()
      documentDetection = null
    }

    // FaceDetection

    AsyncFunction("faceDetectionInitialize") { _: Map<String, Any?> ->
      faceDetection?.dispose()
      faceDetection = FaceCaptureDetection(context)
    }

    AsyncFunction("faceDetectionDetect") { image: ByteArray ->
      val detector = faceDetection ?: throw DetectorNotInitializedException("FaceDetection")
      livenessFaceToMap(detector.detect(ImageUtils.byteArrayToBitmap2(image)))
    }

    AsyncFunction("faceDetectionDispose") {
      faceDetection?.dispose()
      faceDetection = null
    }
  }
}
