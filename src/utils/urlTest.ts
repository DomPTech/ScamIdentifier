/* This function searches the message for a URL and returns true if
*  the domain ending is more likely to be trustworthy. 
*/
export default function urlTest(message: string) {
    for (const word of message.split(/\s+/)) {
        if (URL.canParse(word)) {
            const link = new URL(word);
            const hostname = link.hostname.toLocaleLowerCase();
            if (hostname.endsWith('.edu') || hostname.endsWith('.gov') || hostname.endsWith('.mil')) {
                return true;
            } else {
                return false;
            }
        } 
    }
    return null;
}
