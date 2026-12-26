import "dotenv/config";
import Groq from "groq-sdk";
import readLineSync from "readline-sync";

const groq = new Groq({});

async function cryptoCurrency({ coin }) {
  const response = await fetch(
    `https://api.coingecko.com/api/v3/coins/markets?vs_currency=inr&ids=${coin}`
  );
  const data = await response.json();
  return data;
}

const key = process.env.WEATHER_API_KEY;

async function weatherInformation({ city }) {
  const response = await fetch(
    `http://api.weatherapi.com/v1/current.json?key=${key}=${city}&aqi=no`
  );
  const data = await response.json();
  return data;
}


const tools = [
  {
    type: "function",
    function: {
      name: "cryptoCurrency",
      description:
        "Get the current price or other information related to cryptocurrency like bitcoin, ethereum, etc.",
      parameters: {
        type: "object",
        properties: {
          coin: {
            type: "string",
            description:
              "Name of the cryptocurrency in lowercase like bitcoin, ethereum, etc.",
          },
        },
        required: ["coin"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "weatherInformation",
      description:
        "Get the current weather information of any city like london, goa, kolkata, etc.",
      parameters: {
        type: "object",
        properties: {
          city: {
            type: "string",
            description:
              "Name of the city for which to fetch weather information like london, goa, kolkata, etc.",
          },
        },
        required: ["city"],
      },
    },
  },
];

const toolFunctions = {
  cryptoCurrency: cryptoCurrency,
  weatherInformation: weatherInformation,
};

const messages = [
  {
    role: "system",
    content: "You are a helpful AI assistant.",
  },
];

export const getGroqChatCompletion = async () => {
  return groq.chat.completions.create({
    model: "openai/gpt-oss-20b",
    messages: messages,
    tools: tools,
    tool_choice: "auto",
  });
};


async function runAgent() {
  while (true) {
    const completion = await getGroqChatCompletion();
    const responseMessage = completion.choices[0]?.message;

    
    if (responseMessage?.tool_calls && responseMessage.tool_calls.length > 0) {
      
      messages.push(responseMessage);

      for (const toolCall of responseMessage.tool_calls) {
        const name = toolCall.function.name;
        const args = JSON.parse(toolCall.function.arguments);

        console.log(`Calling tool: ${name} with`, args);

        
        const result = await toolFunctions[name](args);

        messages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify(result),
        });
      }
    } else {
    
      const answer = responseMessage?.content || "";
      console.log("\nAI:", answer, "\n");

      if (answer) {
        messages.push({ role: "assistant", content: answer });
      }
      break;
    }
  }
}

export async function main() {
  console.log("AI Agent started! Type 'exit' anytime to stop.\n");

  while (true) {
    const userQuestion = readLineSync.question("Ask me anything: ").trim();

    if (!userQuestion) {
      console.log("Please enter a question (or type 'exit' to stop).\n");
      continue;
    } else if (userQuestion.toLowerCase() === "exit") {
      console.log("Goodbye! Assistant stopped.");
      break;
    }

    messages.push({ role: "user", content: userQuestion });

    try {
      await runAgent();
    } catch (error) {
      messages.pop();
      console.error("API Error:", error.message);
    }
  }
}

main();