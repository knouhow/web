import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api-client";
import { fetchQuestionSolution, submitExam } from "@/lib/exam/client";
import type { Exam, Question } from "@/lib/exam/types";

vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  apiRequest: vi.fn(),
}));

const question: Question = {
  id: 1,
  number: 1,
  category: null,
  type: "MULTIPLE_CHOICE",
  text: "문항",
  choices: ["가", "나", "다", "라"],
  points: null,
  passageSeq: null,
  images: [],
  tables: [],
};

const exam: Exam = {
  routeId: "1",
  id: 1,
  subjectCode: "subject",
  title: "과목",
  kind: "university",
  examYear: 2019,
  termLabel: "1학기",
  examKind: "FINAL",
  examKindLabel: "기말시험",
  questionCount: 1,
  passages: [],
  questions: [question],
};

const explanation = {
  explanation: "해설",
  explanationStatus: "COMPLETED",
  choiceExplanations: null,
};

describe("복수 정답 API", () => {
  beforeEach(() => vi.resetAllMocks());

  it.each([[0], [0, 3], [0, 1, 2, 3]])(
    "정답 보기에서 인정 정답 %s를 모두 보존한다",
    async (...correctAnswers) => {
      vi.mocked(apiRequest).mockResolvedValue({
        ...explanation,
        correctAnswers,
      });
      const solution = await fetchQuestionSolution(
        question,
        new AbortController().signal,
      );
      expect(solution.correctAnswers).toEqual(correctAnswers);
    },
  );

  it("채점에서 첫 번째가 아닌 인정 정답과 서버의 정답 판정을 보존한다", async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      correctCount: 1,
      answeredCount: 1,
      total: 1,
      score: 100,
      maxScore: 100,
      questions: {
        1: {
          ...explanation,
          selectedAnswer: 3,
          correctAnswers: [0, 3],
          isCorrect: true,
        },
      },
    });
    const result = await submitExam(exam, { "1": 3 });
    expect(result.questions["1"]).toMatchObject({
      selectedAnswer: 3,
      correctAnswers: [0, 3],
      isCorrect: true,
    });
  });

  it.each([[], [0, 4], [0, 0]])(
    "잘못된 정답 배열 %s를 거절한다",
    async (...correctAnswers) => {
      vi.mocked(apiRequest).mockResolvedValue({
        ...explanation,
        correctAnswers,
      });
      await expect(
        fetchQuestionSolution(question, new AbortController().signal),
      ).rejects.toThrow("정답 선지 형식");
    },
  );
});
