Pod::Spec.new do |s|
  s.name           = 'TrailGuardFallDetector'
  s.version        = '1.0.0'
  s.summary        = 'Native Swift fall detection engine for TrailGuard using CoreMotion.'
  s.homepage       = 'https://github.com/SWAGAT10241/Smart-Wearable'
  s.license        = 'MIT'
  s.author         = 'TrailGuard'
  s.source         = { :git => '' }
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.9'
  s.source_files   = '**/*.{h,m,mm,swift}'
  s.frameworks     = 'CoreMotion'
  s.dependency 'ExpoModulesCore'
end
