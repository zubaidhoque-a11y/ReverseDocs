const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function generateStepSuggestions({
    stepBody,
    previousBody,
    errorList
}){
    const response = await groq.chat.completions.create({
    messages: [
        {
            role: 'system',
            content: 'You are a technical documentation improvement assistant.'
        },
        {
            role: 'user',
            content: `Improve this guide step:

            Original Step:
            ${stepBody}

            Previous Version:
            ${previousBody || 'No previous version available'}

            Reader Feedback:
            ${errorList.join('\n')}

            Return a JSON object containing:
            {
                "reason": "Why this improvement is needed",
                "newBody": "Improved step content"
            }

            Do not invent commands, versions, or file names.
            If important information is missing, use [AUTHOR: ...].
            `
        }
    ],
    model: 'qwen/qwen3.8-27b',
    temperature: 0.3
    });

    const content = response.choices[0].message.content;
    const suggestion = JSON.parse(content);

    if (
        typeof suggestion.reason !== 'string' ||
        !suggestion.reason.trim() ||
        typeof suggestion.newBody !== 'string' ||
        !suggestion.newBody.trim()
    ) {
        throw new Error('Invalid AI response format');
    }
    return {
        reason: suggestion.reason,
        newBody: suggestion.newBody
    };

}


module.exports = {
    generateStepSuggestions
};


