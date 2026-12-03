import { expect, type Page } from "@playwright/test";

const questions = Array.from({ length: 25 }, (_, index) => ({
  id: 1001 + index,
  number: index + 1,
  category: null,
  text: `${index + 1}번 기출 문항`,
  choices: ["선지 1", "선지 2", "선지 3", "선지 4"],
}));

const subject = {
  id: 1,
  code: "knou-cs",
  title: "컴퓨터과학개론",
  department: "컴퓨터과학과",
  pastExams: [
    {
      examId: 101,
      examYear: 2025,
      term: "FIRST_SEMESTER",
      termLabel: "1학기",
      kind: "FINAL",
      kindLabel: "기말시험",
      questionCount: 25,
    },
  ],
};

export async function mockApi(page: Page, initiallySignedIn = false) {
  let signedIn = initiallySignedIn;
  let registered = initiallySignedIn;
  let user = {
    email: "student@knou.ac.kr",
    nickname: "student",
    name: "학생 이름",
  };
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === "OPTIONS") {
      await route.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin": request.headers().origin ?? "*",
          "access-control-allow-credentials": "true",
          "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
          "access-control-allow-headers": "content-type",
        },
      });
      return;
    }
    if (path === "/api/subjects") {
      const others = [
        "자료구조",
        "데이터베이스",
        "운영체제",
        "알고리즘",
        "네트워크",
        "소프트웨어",
        "인공지능",
        "웹프로그래밍",
        "정보보호",
        "프로그래밍",
      ].map((title, index) => ({
        id: index + 2,
        code: `subject-${index}`,
        title,
        department: "교양",
        pastExams: [],
      }));
      await route.fulfill({ json: [subject, ...others] });
      return;
    }
    if (path === "/api/exams/101") {
      await route.fulfill({
        json: {
          id: 101,
          subjectCode: subject.code,
          subjectTitle: subject.title,
          examYear: 2025,
          term: "FIRST_SEMESTER",
          termLabel: "1학기",
          kind: "FINAL",
          kindLabel: "기말시험",
          questionCount: 25,
          passages: [],
          questions,
        },
      });
      return;
    }
    if (path === "/api/exams/101/grade") {
      const { answers } = request.postDataJSON() as {
        answers: Record<string, number>;
      };
      const results = Object.fromEntries(
        questions.map((question, index) => {
          const selectedAnswer = answers[String(question.id)] ?? null;
          const correct = index >= 1 && index <= 6 ? 0 : 1;
          return [
            question.id,
            {
              selectedAnswer,
              correctAnswers: [correct],
              isCorrect: selectedAnswer === correct,
              explanation: "해설",
              explanationStatus: "COMPLETED",
              choiceExplanations: null,
            },
          ];
        }),
      );
      const correctCount = Object.values(results).filter(
        (result) => result.isCorrect,
      ).length;
      await route.fulfill({
        json: {
          answeredCount: Object.keys(answers).length,
          correctCount,
          total: 25,
          score: correctCount * 4,
          maxScore: 100,
          questions: results,
        },
      });
      return;
    }
    if (/^\/api\/questions\/\d+\/solution$/.test(path)) {
      await route.fulfill({
        json: {
          correctAnswers: [1],
          explanation: "해설",
          explanationStatus: "COMPLETED",
          choiceExplanations: null,
        },
      });
      return;
    }
    if (path === "/api/mixes") {
      expect(request.postDataJSON()).toEqual({
        categories: ["java", "python"],
      });
      await route.fulfill({
        json: {
          questions: questions.map((question, index) => ({
            ...question,
            id: 2001 + index,
            number: null,
            category: index % 2 ? "python" : "java",
          })),
        },
      });
      return;
    }
    if (path === "/api/auth/me") {
      await route.fulfill(
        signedIn
          ? { json: { user } }
          : {
              status: 401,
              json: { code: "AUTH_001", message: "로그인이 필요합니다." },
            },
      );
      return;
    }
    if (path === "/api/auth/email-verifications") {
      await route.fulfill({
        json: { expiresInSeconds: 600, resendAvailableInSeconds: 0 },
      });
      return;
    }
    if (path === "/api/auth/email-verifications/verify") {
      const { code } = request.postDataJSON() as { code: string };
      if (code !== "123456") {
        await route.fulfill({
          status: 400,
          json: { code: "AUTH_006", message: "인증 코드가 올바르지 않습니다." },
        });
      } else if (registered) {
        signedIn = true;
        await route.fulfill({ json: { isNewUser: false, user } });
      } else await route.fulfill({ json: { isNewUser: true } });
      return;
    }
    if (path === "/api/auth/sign-up") {
      registered = signedIn = true;
      await route.fulfill({ status: 201, json: { user } });
      return;
    }
    if (path === "/api/auth/sign-out") {
      signedIn = false;
      await route.fulfill({ status: 204 });
      return;
    }
    if (path === "/api/users/me" && request.method() === "PATCH") {
      user = { ...user, ...(request.postDataJSON() as Partial<typeof user>) };
      await route.fulfill({ json: { user } });
      return;
    }
    if (path === "/api/users/me" && request.method() === "DELETE") {
      signedIn = registered = false;
      await route.fulfill({ status: 204 });
      return;
    }
    await route.fulfill({
      status: 404,
      json: { code: "TEST_404", message: `예상하지 못한 API: ${path}` },
    });
  });
}
