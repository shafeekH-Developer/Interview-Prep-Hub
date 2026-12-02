import { describe, it, expect } from "@jest/globals";
import { readQuestionBody } from "./validateQuestion";

const validBody = {
  question: "What is a closure?",
  answer: "A function that remembers its outer scope.",
  topic: "JavaScript",
  difficulty: "Easy",
};

describe("readQuestionBody (create)", () => {
  it("accepts a valid question", () => {
    const result = readQuestionBody(validBody);
    expect(result.error).toBeUndefined();
    expect(result.data).toMatchObject({
      question: "What is a closure?",
      topic: "JavaScript",
      difficulty: "Easy",
    });
  });

  it("trims spaces around the question and topic", () => {
    const result = readQuestionBody({
      ...validBody,
      question: "  What is hoisting?  ",
      topic: "  JavaScript ",
    });
    expect(result.data.question).toBe("What is hoisting?");
    expect(result.data.topic).toBe("JavaScript");
  });

  it("rejects a body that is not an object", () => {
    expect(readQuestionBody(null).error).toBe("Invalid request body");
    expect(readQuestionBody("hello").error).toBe("Invalid request body");
  });

  it("rejects a missing or blank question", () => {
    expect(readQuestionBody({ ...validBody, question: undefined }).error).toBe(
      "Question is required"
    );
    expect(readQuestionBody({ ...validBody, question: "   " }).error).toBe(
      "Question is required"
    );
  });

  it("rejects a question longer than 500 characters", () => {
    const result = readQuestionBody({
      ...validBody,
      question: "a".repeat(501),
    });
    expect(result.error).toMatch(/too long/);
  });

  it("rejects a missing topic", () => {
    const result = readQuestionBody({ ...validBody, topic: "" });
    expect(result.error).toMatch(/Topic is required/);
  });

  it("rejects a topic longer than 50 characters", () => {
    const result = readQuestionBody({ ...validBody, topic: "t".repeat(51) });
    expect(result.error).toMatch(/Topic is required/);
  });

  it("rejects an answer that is not text or is too long", () => {
    expect(readQuestionBody({ ...validBody, answer: 123 }).error).toMatch(
      /Answer must be text/
    );
    expect(
      readQuestionBody({ ...validBody, answer: "a".repeat(5001) }).error
    ).toMatch(/Answer must be text/);
  });

  it("rejects an unknown difficulty", () => {
    const result = readQuestionBody({ ...validBody, difficulty: "Impossible" });
    expect(result.error).toBe("Difficulty must be Easy, Medium or Hard");
  });
});

describe("readQuestionBody (partial update)", () => {
  it("allows updating only the status", () => {
    const result = readQuestionBody({ status: "Confident" }, true);
        expect(result.error).toBeUndefined();
    expect(result.data).toEqual({ status: "Confident" });
  });

  it("rejects an unknown status", () => {
    const result = readQuestionBody({ status: "Done" }, true);
    expect(result.error).toBe("Status must be New, Learning or Confident");
  });

  it("converts a valid revision date to a Date", () => {
    const result = readQuestionBody(
      { nextRevision: "2026-12-10T10:00:00.000Z" },
      true
    );
    expect(result.error).toBeUndefined();
    expect(result.data.nextRevision).toBeInstanceOf(Date);
  });

  it("rejects an invalid revision date", () => {
    const result = readQuestionBody({ nextRevision: "not-a-date" }, true);
    expect(result.error).toBe("Revision date is not valid");
  });

  it("still rejects a blank question when one is sent", () => {
    const result = readQuestionBody({ question: "  " }, true);
    expect(result.error).toBe("Question is required");
  });
});