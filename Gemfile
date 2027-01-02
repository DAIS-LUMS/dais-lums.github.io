# For previewing the site on your own computer (see "Preview" in the README). GitHub does not use this file.
source "https://rubygems.org"

# The version GitHub Pages builds the site with: https://pages.github.com/versions/
gem "jekyll", "3.10.0"

# The Ruby that comes with macOS (2.6) cannot use the ready-made versions of newer ffi releases
gem "ffi", "< 1.17" if Gem::Version.new(RUBY_VERSION) < Gem::Version.new("3.0")

# Newer Ruby versions no longer include these
if Gem::Version.new(RUBY_VERSION) >= Gem::Version.new("3.4")
  gem "base64"
  gem "bigdecimal"
end
