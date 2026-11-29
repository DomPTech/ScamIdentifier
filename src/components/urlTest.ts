export default function urlTest(message: string): boolean {
    for (const word in message.split(/\s+/)) {
        if (URL.canParse(word)) {}
    }
    // placeholder
    return true;
}