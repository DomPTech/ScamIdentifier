/**
* This function searches the message for a URL.
* It returns null if the message does not contain a valid URL. 
* Else, it returns a urlScore from 0-2. 0 is likely to be safe, while 2 is more suspicious. 
*/
export default function urlTest(message: string) {
    let urlScore = 0;
    let domainCount = 0;
    for (const word of message.split(/\s+/)) {
        if (URL.canParse(word)) {
            const link = new URL(word);
            const hostname = link.hostname.toLocaleLowerCase();
            if (hostname.endsWith('.edu') || hostname.endsWith('.gov') || hostname.endsWith('.mil')) {
                urlScore += 0;
            } else {
                urlScore++;
            }
            for (const c of hostname) {
                if (c == ".") {
                    domainCount++;
                }
            }
            if (domainCount > 3) {
                urlScore++;
            }
            return urlScore;
        }
    }
    return null;
}
