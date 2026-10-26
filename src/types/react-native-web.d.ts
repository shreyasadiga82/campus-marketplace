declare module 'react-native-web' {
  export const Linking: {
    canOpenURL: (url: string) => Promise<boolean>;
    openURL: (url: string) => Promise<any>;
  };
  export const Platform: {
    OS: string;
    select: <T>(obj: { [key: string]: T }) => T;
  };
}
