import ExpoModulesCore
import UIKit

/// Hosts one EkycID SDK camera view that is created at `start()` time, after React mounted us.
class CameraHostView: ExpoView {
  /// The SDK sizes its camera preview from the frame passed at init. Before the first layout pass
  /// our bounds can be empty, so fall back to the screen size (what the Flutter plugin always used).
  var initialCameraFrame: CGRect {
    return bounds.isEmpty ? UIScreen.main.bounds : bounds
  }

  /// Set from JS; the module functions find this view by it (see ScannerViewRegistry).
  var viewId: String? {
    didSet {
      if let oldValue { ScannerViewRegistry.unregister(oldValue, self) }
      if let viewId {
        ScannerViewRegistry.register(viewId, self)
        if window != nil { ScannerViewRegistry.notifyMounted(viewId) }
      }
    }
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if let viewId {
      if window != nil {
        ScannerViewRegistry.register(viewId, self)
        ScannerViewRegistry.notifyMounted(viewId)
      } else {
        ScannerViewRegistry.unregister(viewId, self)
      }
    }
  }

  func attachCamera(_ view: UIView) {
    view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    addSubview(view)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    for subview in subviews {
      subview.frame = bounds
    }
  }
}
