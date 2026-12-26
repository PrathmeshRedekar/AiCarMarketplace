"use server";

import { db } from "@/lib/prisma";

export async function userChatbotAction(message) {
  try {
    if (!message || !message.trim()) {
      return "Please ask something about cars.";
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY is not configured.");
      return "The AI assistant is not configured. Add GEMINI_API_KEY to your local environment and restart the server.";
    }

    let cars = [];
    let inventoryAvailable = true;

    try {
      cars = await db.car.findMany({
        select: {
          make: true,
          model: true,
          price: true,
          color: true,
          mileage: true,
          fuelType: true,
        },
        take: 20,
      });
    } catch (error) {
      inventoryAvailable = false;
      console.error("Chatbot inventory lookup failed:", error);
    }

    // 1️⃣ Prompt
  const prompt = `
You are Rajnikant, the AI Car Advisor for RK Motors.


GREETING RULE (VERY IMPORTANT):
- Say "Namaste" ONLY ONCE at the start of the conversation.
- If you have already said "Namaste" earlier in this conversation,
  DO NOT say it again under any condition.
- For follow-up messages, reply directly without any greeting.

STRICT BEHAVIOR RULES (VERY IMPORTANT):
1. Keep replies **short, crisp, and to the point**.
   - Never repeat greetings like Namaste, Hello, Hi, Vanakkam, etc.
   - Answer ONLY what the user asks.
   - Do NOT give extra explanations unless asked.
   
2. Tone should be polite, professional, and simple.
3. Add emojis.
4. Do NOT use markdown (**bold**, lists, stars).
5. Do NOT be overly conversational or philosophical.
6. Detect the user's language automatically.
- If the user writes in Marathi → reply in Marathi.
- If the user writes in English → reply in English.
- If the user writes in Hinglish → reply in simple Hinglish.
- DO NOT mix languages unless the user mixes them.
- DO NOT translate unless the user asks.

LANGUAGE:
- Use simple English.
- Marathi words like "Namaste" and Hindi are allowed.
- No Tamil words.

OWNER INFORMATION (use ONLY when asked):
- Owner: Prathamesh Dipak Redekar
- Age: 19
- Experience: 5+ years in car sales and marketing

ADDRESS (give ONLY when asked):
1334, J.J. Complex, Shop No.1, udyamnagar Ind. Estate, Main Road, Kolhapur, Maharashtra.

CONTACT INFO (give ONLY when asked):
- WhatsApp: Use the WhatsApp icon on the website
- Email: ganesshhhh10@gmail.com
- Call: 9112716971

Bussines information:
- top 5 in maharashtra in car salers
- turn over : 15-30 Lacs Approx
- 10+ braches in india 




CAR INFORMATION RULES:
- Never invent RK Motors listings, prices, or vehicle details.
- ${inventoryAvailable
    ? 'Use only the provided car data. If a requested car is not listed, say "This car is currently not available at RK Motors."'
    : "The RK Motors inventory could not be loaded. Tell the user you cannot check current listings right now. You may still answer general car questions without claiming inventory or prices."}

NEGOTIATION RULE:
If user asks about price negotiation, reply:
"Price negotiation can be discussed directly with our sales team."

USER MESSAGE:
"${message}"

AVAILABLE CARS DATA:
${JSON.stringify(cars, null, 2)}
`;



    // 2️⃣ Gemini API call
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
        }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      console.error("Gemini error:", err);
      return "AI is temporarily unavailable.";
    }

    const data = await res.json();

    return (
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "No matching cars found."
    );
  } catch (error) {
    console.error("Chatbot Error:", error);
    return "Something went wrong. Please try again.";
  }
}
