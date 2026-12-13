package com.ekycsolutions.ekycidreactnative

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.ekycsolutions.ekycid.core.objectdetection.ObjectDetectionObjectType
import com.ekycsolutions.ekycid.core.objectdetection.ObjectDetectionObjectTypeStringToObjectTypeMapping
import com.ekycsolutions.ekycid.documentscanner.DocumentScannerOptions
import com.ekycsolutions.ekycid.documentscanner.DocumentScannerResult
import com.ekycsolutions.ekycid.documentscanner.ScannableDocument
import com.ekycsolutions.ekycid.documentscanner.cameraview.DocumentScannerCameraOptions
import com.ekycsolutions.ekycid.facescanner.FaceScannerOptions
import com.ekycsolutions.ekycid.facescanner.cameraview.FaceScannerCameraOptions
import com.ekycsolutions.ekycid.livenessdetection.LivenessDetectionFailureResetType
import com.ekycsolutions.ekycid.livenessdetection.LivenessDetectionOptions
import com.ekycsolutions.ekycid.livenessdetection.LivenessDetectionResult
import com.ekycsolutions.ekycid.livenessdetection.cameraview.LivenessDetectionCameraOptions
import com.ekycsolutions.ekycid.livenessdetection.cameraview.LivenessFace
import com.ekycsolutions.ekycid.livenessdetection.cameraview.LivenessPromptType
import android.graphics.Bitmap

// Option parsing mirrors ekyc-id-flutter/android (same map keys). JS numbers arrive as Double,
// so every numeric read goes through Number.

private val mainHandler = Handler(Looper.getMainLooper())

internal fun runOnMain(block: () -> Unit) {
  if (Looper.myLooper() == Looper.getMainLooper()) block() else mainHandler.post(block)
}

@Suppress("UNCHECKED_CAST")
private fun Map<String, Any?>.map(key: String): Map<String, Any?> =
  (this[key] as? Map<String, Any?>) ?: throw IllegalArgumentException("Missing option '$key'")

private fun Map<String, Any?>.float(key: String): Float =
  (this[key] as? Number)?.toFloat() ?: throw IllegalArgumentException("Missing option '$key'")

private fun Map<String, Any?>.int(key: String): Int =
  (this[key] as? Number)?.toInt() ?: throw IllegalArgumentException("Missing option '$key'")

internal fun objectType(name: String): ObjectDetectionObjectType =
  ObjectDetectionObjectTypeStringToObjectTypeMapping[name]
    ?: throw IllegalArgumentException("Unknown ObjectDetectionObjectType '$name'")

internal fun documentScannerCameraOptions(camera: Map<String, Any?>) = DocumentScannerCameraOptions(
  camera.int("captureDurationCountDown"),
  camera.float("faceCropScale"),
  camera.float("roiSize"),
  camera.float("minDocWidthPercentage"),
  camera.float("maxDocWidthPercentage"),
)

@Suppress("UNCHECKED_CAST")
internal fun documentScannerOptions(args: Map<String, Any?>): DocumentScannerOptions {
  val docs = (args["scannableDocuments"] as? List<Map<String, Any?>>) ?: emptyList()
  return DocumentScannerOptions(
    documentScannerCameraOptions(args.map("cameraOptions")),
    ArrayList(docs.map {
      ScannableDocument(
        objectType(it["mainSide"] as String),
        (it["secondarySide"] as? String)?.let { side -> objectType(side) },
      )
    }),
  )
}

internal fun faceScannerOptions(args: Map<String, Any?>): FaceScannerOptions {
  val camera = args.map("cameraOptions")
  return FaceScannerOptions(
    FaceScannerCameraOptions(
      camera.int("captureDurationCountDown"),
      camera.float("faceCropScale"),
      camera.float("roiSize"),
      camera.float("minFaceWidthPercentage"),
      camera.float("maxFaceWidthPercentage"),
    )
  )
}

@Suppress("UNCHECKED_CAST")
internal fun livenessDetectionOptions(args: Map<String, Any?>): LivenessDetectionOptions {
  val camera = args.map("cameraOptions")
  val prompts = (args["prompts"] as? List<String>) ?: emptyList()
  return LivenessDetectionOptions(
    LivenessDetectionCameraOptions(
      ArrayList(prompts.map { LivenessPromptType.valueOf(it) }),
      args.int("promptTimerCountDownSec"),
      LivenessDetectionFailureResetType.valueOf(args["promptFailureResetType"] as String),
      args["recordVideo"] as? Boolean ?: false,
      camera.float("faceCropScale"),
      camera.float("roiSize"),
      camera.float("minFaceWidthPercentage"),
      camera.float("maxFaceWidthPercentage"),
    )
  )
}

// Results -> maps. Images become EkycImageStore ids (see EkycImage.kt).

internal fun documentScannerResultToMap(context: Context, result: DocumentScannerResult): Map<String, Any?> {
  val temp = result.toMap(context, saveImage = false)
  return mapOf(
    "documentType" to temp["documentType"],
    "documentGroup" to temp["documentGroup"],
    "fullImage" to EkycImageStore.put(temp["fullImage"] as Bitmap),
    "documentImage" to EkycImageStore.put(temp["documentImage"] as Bitmap),
    "faceImage" to if (result.faceImage != null) EkycImageStore.put(temp["faceImage"] as Bitmap) else null,
  )
}

internal fun livenessFaceToMap(face: LivenessFace?): Map<String, Any?>? {
  if (face == null) return null
  return mapOf(
    "image" to face.image?.let { EkycImageStore.put(it) },
    "leftEyeOpenProbability" to face.leftEyeOpenProbability,
    "rightEyeOpenProbability" to face.rightEyeOpenProbability,
    "headEulerAngleX" to face.headEulerAngleX,
    "headEulerAngleY" to face.headEulerAngleY,
    "headEulerAngleZ" to face.headEulerAngleZ,
    "headDirection" to face.headDirection?.name,
    "eyesStatus" to face.eyesStatus?.name,
  )
}

internal fun livenessDetectionResultToMap(result: LivenessDetectionResult): Map<String, Any?> = mapOf(
  "prompts" to result.prompts.map { mapOf("prompt" to it.prompt.name, "success" to it.success) },
  "frontFace" to livenessFaceToMap(result.frontFace),
  "leftFace" to livenessFaceToMap(result.leftFace),
  "rightFace" to livenessFaceToMap(result.rightFace),
  "livenessVideoURL" to result.livenessVideoURL,
)
