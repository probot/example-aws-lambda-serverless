import { suite } from "uvu";
import * as assert from "uvu/assert";
import nock from "nock";
import {
  Probot,
  ProbotOctokit,
} from "@probot/adapter-aws-lambda-serverless";

import app from "./app.js";

/** @type {import('probot').Probot */
let probot;
const test = suite("app");
test.before(async () => {
  nock.disableNetConnect();
});

test.before.each(() => {
  probot = new Probot({
    // simple authentication as alternative to appId/privateKey
    githubToken: "test",
    // disable logs
    logLevel: "warn",
    // disable request throttling and retries
    Octokit: ProbotOctokit.defaults({
      throttle: { enabled: false },
      retry: { enabled: false },
    }),
  });
  probot.load(app);
});

test("receives issues.opened event", async function () {
  const mock = nock("https://api.github.com")
    .post(
      "/repos/probot/example-aws-lambda-serverless/issues/1/comments",
      (requestBody) => {
        assert.equal(requestBody, { body: "Hello, World!" });

        return true;
      }
    )
    .reply(201, {});

  await probot.receive({
    name: "issues",
    id: "1",
    payload: {
      action: "opened",
      repository: {
        owner: {
          login: "probot",
        },
        name: "example-aws-lambda-serverless",
      },
      issue: {
        number: 1,
      },
    },
  });

  assert.equal(mock.activeMocks(), []);
});

test.run();
