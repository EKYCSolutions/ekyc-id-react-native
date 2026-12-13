import ExpoModulesCore
import UIKit

/// A scanned JPEG image held natively. JS reads `.bytes` (ArrayBuffer over JSI) or `.uri`
/// (file written to the caches directory on first access).
public final class EkycImage: SharedObject {
  let jpeg: Data
  private var file: URL?
  private let lock = NSLock()

  init(jpeg: Data) {
    self.jpeg = jpeg
    super.init()
  }

  func arrayBuffer() throws -> ArrayBuffer {
    return try ArrayBuffer.copy(data: jpeg)
  }

  func uri() throws -> String {
    lock.lock()
    defer { lock.unlock() }
    if let file, FileManager.default.fileExists(atPath: file.path) {
      return file.absoluteString
    }
    let caches = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
    let dir = caches.appendingPathComponent("ekycid", isDirectory: true)
    try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    let out = dir.appendingPathComponent("\(UUID().uuidString).jpg")
    try jpeg.write(to: out)
    file = out
    return out.absoluteString
  }

  public override func sharedObjectDidRelease() {
    super.sharedObjectDidRelease()
    if let file {
      try? FileManager.default.removeItem(at: file)
    }
    file = nil
  }
}

/// View events and function results are serialized dictionaries, which cannot carry shared
/// objects or ArrayBuffers. Native code parks image bytes here and sends an id; the JS layer
/// immediately claims each id with `takeImage(id)`, which turns it into an `EkycImage`.
enum EkycImageStore {
  private static let maxPending = 64
  private static var pending: [String: Data] = [:]
  private static var order: [String] = []
  private static let lock = NSLock()

  static func put(_ jpeg: Data) -> String {
    lock.lock()
    defer { lock.unlock() }
    let id = UUID().uuidString
    pending[id] = jpeg
    order.append(id)
    while order.count > maxPending {
      pending.removeValue(forKey: order.removeFirst())
    }
    return id
  }

  /// Same JPEG quality as the Flutter plugin's iOS bridge.
  static func put(_ image: UIImage?, quality: CGFloat = 0.8) -> String? {
    guard let data = image?.jpegData(compressionQuality: quality) else {
      return nil
    }
    return put(data)
  }

  static func take(_ id: String) -> Data? {
    lock.lock()
    defer { lock.unlock() }
    order.removeAll { $0 == id }
    return pending.removeValue(forKey: id)
  }
}
