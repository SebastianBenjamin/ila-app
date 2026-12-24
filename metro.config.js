const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('html'); // the 3D trees are one offline web page in assets/
module.exports = config;
