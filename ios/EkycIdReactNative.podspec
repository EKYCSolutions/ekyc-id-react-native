require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'EkycIdReactNative'
  s.version        = package['version']
  s.summary        = package['description']
  s.description    = package['description']
  s.license        = package['license']
  s.author         = package['author']
  s.homepage       = package['homepage']
  s.platforms      = {
    :ios => '16.4'
  }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  # Keep in sync with ekyc-id-flutter/ios/ekyc_id_flutter.podspec.
  s.dependency 'EkycID', '~> 2.0.42'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    # EkycID ships arm64/x86_64 slices only (see the Flutter README).
    'EXCLUDED_ARCHS[sdk=iphonesimulator*]' => 'i386',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
