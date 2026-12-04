import { Linking } from 'react-native';

// "519-661-0343,220" -> dial 519-661-0343 then extension 220
export const callNumber = number => Linking.openURL('tel:' + number.replace(/[^0-9+,]/g, ''));

export const openMap = address =>
    Linking.openURL('https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent(address + ', London, ON'));
