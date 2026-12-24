// Font files for each look: regular and bold. The names match the files, because Android widgets find fonts by file name.
export const FONTS: Record<string, { regular: string; bold: string; files: Record<string, number> }> = {
  sunset: {
    regular: 'PlusJakartaSans_400Regular',
    bold: 'PlusJakartaSans_700Bold',
    files: {
      PlusJakartaSans_400Regular: require('@expo-google-fonts/plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf'),
      PlusJakartaSans_700Bold: require('@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf'),
    },
  },
  dial: {
    regular: 'SairaSemiCondensed_400Regular',
    bold: 'SairaSemiCondensed_600SemiBold',
    files: {
      SairaSemiCondensed_400Regular: require('@expo-google-fonts/saira-semi-condensed/400Regular/SairaSemiCondensed_400Regular.ttf'),
      SairaSemiCondensed_600SemiBold: require('@expo-google-fonts/saira-semi-condensed/600SemiBold/SairaSemiCondensed_600SemiBold.ttf'),
    },
  },
  ring: {
    regular: 'Lexend_400Regular',
    bold: 'Lexend_600SemiBold',
    files: {
      Lexend_400Regular: require('@expo-google-fonts/lexend/400Regular/Lexend_400Regular.ttf'),
      Lexend_600SemiBold: require('@expo-google-fonts/lexend/600SemiBold/Lexend_600SemiBold.ttf'),
    },
  },
  chai: {
    regular: 'Baloo2_400Regular',
    bold: 'Baloo2_700Bold',
    files: {
      Baloo2_400Regular: require('@expo-google-fonts/baloo-2/400Regular/Baloo2_400Regular.ttf'),
      Baloo2_700Bold: require('@expo-google-fonts/baloo-2/700Bold/Baloo2_700Bold.ttf'),
    },
  },
  metro: {
    regular: 'DMSans_400Regular',
    bold: 'DMSans_700Bold',
    files: {
      DMSans_400Regular: require('@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf'),
      DMSans_700Bold: require('@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf'),
    },
  },
  battery: {
    regular: 'SpaceGrotesk_400Regular',
    bold: 'SpaceGrotesk_600SemiBold',
    files: {
      SpaceGrotesk_400Regular: require('@expo-google-fonts/space-grotesk/400Regular/SpaceGrotesk_400Regular.ttf'),
      SpaceGrotesk_600SemiBold: require('@expo-google-fonts/space-grotesk/600SemiBold/SpaceGrotesk_600SemiBold.ttf'),
    },
  },
  calendar: {
    regular: 'Nunito_400Regular',
    bold: 'Nunito_800ExtraBold',
    files: {
      Nunito_400Regular: require('@expo-google-fonts/nunito/400Regular/Nunito_400Regular.ttf'),
      Nunito_800ExtraBold: require('@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf'),
    },
  },
  moon: {
    regular: 'Fraunces_400Regular',
    bold: 'Fraunces_600SemiBold',
    files: {
      Fraunces_400Regular: require('@expo-google-fonts/fraunces/400Regular/Fraunces_400Regular.ttf'),
      Fraunces_600SemiBold: require('@expo-google-fonts/fraunces/600SemiBold/Fraunces_600SemiBold.ttf'),
    },
  },
  trail: {
    regular: 'Bitter_400Regular',
    bold: 'Bitter_700Bold',
    files: {
      Bitter_400Regular: require('@expo-google-fonts/bitter/400Regular/Bitter_400Regular.ttf'),
      Bitter_700Bold: require('@expo-google-fonts/bitter/700Bold/Bitter_700Bold.ttf'),
    },
  },
  coins: {
    regular: 'Rubik_400Regular',
    bold: 'Rubik_700Bold',
    files: {
      Rubik_400Regular: require('@expo-google-fonts/rubik/400Regular/Rubik_400Regular.ttf'),
      Rubik_700Bold: require('@expo-google-fonts/rubik/700Bold/Rubik_700Bold.ttf'),
    },
  },
  poster: {
    regular: 'Archivo_400Regular',
    bold: 'Archivo_800ExtraBold',
    files: {
      Archivo_400Regular: require('@expo-google-fonts/archivo/400Regular/Archivo_400Regular.ttf'),
      Archivo_800ExtraBold: require('@expo-google-fonts/archivo/800ExtraBold/Archivo_800ExtraBold.ttf'),
    },
  },
  garden: {
    regular: 'Quicksand_500Medium',
    bold: 'Quicksand_700Bold',
    files: {
      Quicksand_500Medium: require('@expo-google-fonts/quicksand/500Medium/Quicksand_500Medium.ttf'),
      Quicksand_700Bold: require('@expo-google-fonts/quicksand/700Bold/Quicksand_700Bold.ttf'),
    },
  },
  soft: {
    regular: 'Poppins_400Regular',
    bold: 'Poppins_600SemiBold',
    files: {
      Poppins_400Regular: require('@expo-google-fonts/poppins/400Regular/Poppins_400Regular.ttf'),
      Poppins_600SemiBold: require('@expo-google-fonts/poppins/600SemiBold/Poppins_600SemiBold.ttf'),
    },
  },
  glossy: {
    regular: 'Signika_400Regular',
    bold: 'Signika_600SemiBold',
    files: {
      Signika_400Regular: require('@expo-google-fonts/signika/400Regular/Signika_400Regular.ttf'),
      Signika_600SemiBold: require('@expo-google-fonts/signika/600SemiBold/Signika_600SemiBold.ttf'),
    },
  },
  paper: {
    regular: 'BricolageGrotesque_400Regular',
    bold: 'BricolageGrotesque_700Bold',
    files: {
      BricolageGrotesque_400Regular: require('@expo-google-fonts/bricolage-grotesque/400Regular/BricolageGrotesque_400Regular.ttf'),
      BricolageGrotesque_700Bold: require('@expo-google-fonts/bricolage-grotesque/700Bold/BricolageGrotesque_700Bold.ttf'),
    },
  },
  layered: {
    regular: 'Figtree_400Regular',
    bold: 'Figtree_800ExtraBold',
    files: {
      Figtree_400Regular: require('@expo-google-fonts/figtree/400Regular/Figtree_400Regular.ttf'),
      Figtree_800ExtraBold: require('@expo-google-fonts/figtree/800ExtraBold/Figtree_800ExtraBold.ttf'),
    },
  },
};
