interface URLResult {
    url: string;
    score: number;
}

/**
* This function searches the message for a URL.
* It returns urlResults, an array containing each URL and its score. 
* The score is a number from 0-2. 0 is likely to be safe, while 2 is more suspicious. 
*/
export default function urlTest(message: string) {
    let urlResults: URLResult[] = [];
    for (const word of message.split(/\s+/)) {
        let urlScore = 0;
        let domainCount = 0;
        if (URL.canParse(word)) {
            const link = new URL(word);
            const hostname = link.hostname.toLocaleLowerCase();
            if (!(hostname.endsWith('.edu') || hostname.endsWith('.gov') || hostname.endsWith('.mil'))) {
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
            const urlResult: URLResult = {
                url: word,
                score: urlScore,
            }
            urlResults.push(urlResult);
        }
    }
    return urlResults;
}
