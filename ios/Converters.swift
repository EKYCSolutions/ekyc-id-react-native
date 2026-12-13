import EkycID
import ExpoModulesCore
import Foundation

// Option parsing mirrors ekyc-id-flutter/ios (same dictionary keys).

struct InvalidOptionException: Error, CustomStringConvertible {
  let key: String
  var description: String { "Missing or invalid option '\(key)'" }
}

private func number(_ dict: [String: Any], _ key: String) throws -> NSNumber {
  guard let value = dict[key] as? NSNumber else { throw InvalidOptionException(key: key) }
  return value
}

private func dictionary(_ dict: [String: Any], _ key: String) throws -> [String: Any] {
  guard let value = dict[key] as? [String: Any] else { throw InvalidOptionException(key: key) }
  return value
}

func objectType(_ name: String) throws -> ObjectDetectionObjectType {
  guard let type = StringToObjectDetectionObjectTypeMapping[name] else {
    throw InvalidOptionException(key: "ObjectDetectionObjectType.\(name)")
  }
  return type
}

func documentScannerCameraOptions(_ camera: [String: Any]) throws -> DocumentScannerCameraOptions {
  return DocumentScannerCameraOptions(
    captureDurationCountDown: try number(camera, "captureDurationCountDown").intValue,
    faceCropScale: try number(camera, "faceCropScale").floatValue,
    roiSize: try number(camera, "roiSize").floatValue,
    minDocWidthPercentage: try number(camera, "minDocWidthPercentage").floatValue,
    maxDocWidthPercentage: try number(camera, "maxDocWidthPercentage").floatValue
  )
}

func documentScannerOptions(_ args: [String: Any]) throws -> DocumentScannerOptions {
  let docs = args["scannableDocuments"] as? [[String: Any]] ?? []
  return DocumentScannerOptions(
    cameraOptions: try documentScannerCameraOptions(try dictionary(args, "cameraOptions")),
    scannableDocuments: try docs.map { doc in
      guard let mainSide = doc["mainSide"] as? String else {
        throw InvalidOptionException(key: "scannableDocuments.mainSide")
      }
      let secondarySide = doc["secondarySide"] as? String
      return ScannableDocument(
        mainSide: try objectType(mainSide),
        secondarySide: try secondarySide.map { try objectType($0) }
      )
    }
  )
}

func faceScannerCameraOptions(_ camera: [String: Any]) throws -> FaceScannerCameraOptions {
  return FaceScannerCameraOptions(
    captureDurationCountDown: try number(camera, "captureDurationCountDown").intValue,
    faceCropScale: try number(camera, "faceCropScale").floatValue,
    roiSize: try number(camera, "roiSize").floatValue,
    minFaceWidthPercentage: try number(camera, "minFaceWidthPercentage").floatValue,
    maxFaceWidthPercentage: try number(camera, "maxFaceWidthPercentage").floatValue
  )
}

func faceScannerOptions(_ args: [String: Any]) throws -> FaceScannerOptions {
  return FaceScannerOptions(cameraOptions: try faceScannerCameraOptions(try dictionary(args, "cameraOptions")))
}

private let failureResetTypes: [String: LivenessDetectionFailureResetType] = [
  "MARK_AS_FAILURE": .MARK_AS_FAILURE,
  "RESET_CURRENT": .RESET_CURRENT,
  "RESET_FROM_START": .RESET_FROM_START,
]

func livenessDetectionOptions(_ args: [String: Any]) throws -> LivenessDetectionOptions {
  let camera = try dictionary(args, "cameraOptions")
  let prompts = try (args["prompts"] as? [String] ?? []).map { name -> LivenessPromptType in
    guard let prompt = LivenessPromptType(rawValue: name) else { throw InvalidOptionException(key: "prompts.\(name)") }
    return prompt
  }
  guard let resetName = args["promptFailureResetType"] as? String, let resetType = failureResetTypes[resetName] else {
    throw InvalidOptionException(key: "promptFailureResetType")
  }
  return LivenessDetectionOptions(
    cameraOptions: LivenessDetectionCameraOptions(
      prompts: prompts,
      promptTimerCountDownSec: try number(args, "promptTimerCountDownSec").intValue,
      promptFailureResetType: resetType,
      recordVideo: args["recordVideo"] as? Bool ?? false,
      faceCropScale: try number(camera, "faceCropScale").floatValue,
      roiSize: try number(camera, "roiSize").floatValue,
      minFaceWidthPercentage: try number(camera, "minFaceWidthPercentage").floatValue,
      maxFaceWidthPercentage: try number(camera, "maxFaceWidthPercentage").floatValue
    )
  )
}

/// Drops nil values: a missing key reads as `null` on the JS side.
func compact(_ dict: [String: Any?]) -> [String: Any] {
  return dict.compactMapValues { $0 }
}

// Results -> dictionaries. Images become EkycImageStore ids (see EkycImage.swift).
// Enum names: String enums use rawValue (== case name); others use "\(value)" like the Flutter bridge.

func documentScannerResultToDictionary(_ result: DocumentScannerResult) -> [String: Any] {
  return compact([
    "documentType": "\(result.documentType)",
    "documentGroup": "\(result.documentGroup)",
    "fullImage": EkycImageStore.put(result.fullImage),
    "documentImage": EkycImageStore.put(result.documentImage),
    "faceImage": EkycImageStore.put(result.faceImage),
  ])
}

func livenessFaceToDictionary(_ face: LivenessFace?) -> [String: Any]? {
  guard let face else { return nil }
  return compact([
    "image": EkycImageStore.put(face.image),
    "leftEyeOpenProbability": face.leftEyeOpenProbability,
    "rightEyeOpenProbability": face.rightEyeOpenProbability,
    "headEulerAngleX": face.headEulerAngleX,
    "headEulerAngleY": face.headEulerAngleY,
    "headEulerAngleZ": face.headEulerAngleZ,
    "headDirection": face.headDirection.map { "\($0)" },
    "eyesStatus": face.eyesStatus.map { "\($0)" },
  ])
}

func livenessDetectionResultToDictionary(_ result: LivenessDetectionResult) -> [String: Any] {
  return compact([
    "prompts": result.prompts.map { compact(["prompt": $0.prompt.rawValue, "success": $0.success]) },
    "frontFace": livenessFaceToDictionary(result.frontFace),
    "leftFace": livenessFaceToDictionary(result.leftFace),
    "rightFace": livenessFaceToDictionary(result.rightFace),
    "livenessVideoURL": result.livenessVideoURL,
  ])
}
