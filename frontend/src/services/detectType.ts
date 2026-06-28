type InputType = "ipv6" | "email" | "domain" | "unknown";

export function detectType(input: string): InputType {
    const value = input.trim();

    const ipv6Regex =
        /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|(([0-9a-fA-F]{1,4}:){1,7}:)|(:([0-9a-fA-F]{1,4}:){1,7})|(([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}))$/;

    const emailRegex =
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    const domainRegex =
        /^(?!-)(?:[a-zA-Z0-9-]{1,63}\.)+[a-zA-Z]{2,63}$/;

    if (ipv6Regex.test(value)) {
        return "ipv6";
    }

    if (emailRegex.test(value)) {
        return "email";
    }

    if (domainRegex.test(value)) {
        return "domain";
    }

    return "unknown";
}