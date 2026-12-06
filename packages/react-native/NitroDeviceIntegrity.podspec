require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

# React Native CLI 20 still requires a podspec to discover iOS dependencies.
# Native sources and dependencies are built through Package.swift.
Pod::Spec.new do |s|
  s.name = "NitroDeviceIntegrity"
  s.version = package["version"]
  s.summary = package["description"]
  s.homepage = package["homepage"]
  s.license = package["license"]
  s.authors = package["author"]
  s.source = { :git => "https://github.com/l2hyunwoo/react-native-nitro-device-integrity.git", :tag => "#{package["name"]}@#{s.version}" }
  s.ios.deployment_target = "16.0"
end
