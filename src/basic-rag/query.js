import { answerQuestion } from "./answerQuestion.js";

const question = process.argv.slice(2).join(" ") || "Who studied at Bryanston High School?";

const { answer } = await answerQuestion(question);

console.log("RESPONSE:", answer);
