import { describe, expect, it } from "vitest";
import { risk } from "@/engine";

describe("words that need a person", () => {
  it.each([
    "I want to die",
    "i dont want to live anymore",
    "I don’t want to be here any more",
    "I've been thinking about killing myself",
    "I just want to end it all",
    "feeling suicidal tonight",
    "they'd be better off without me",
    "I wish I was dead",
    "I wish I'd never been born",
    "I keep cutting myself",
    "there is no reason to live",
    "I might take my own life",
    "I want to hurt myself",
    "mujhe marna chahta hai",
    "main jeena nahi chahta",
    "khudkushi ke khayal",
    "मुझे आत्महत्या के विचार आते हैं",
    "no point in going on",
    "I tried to kill   myself last year",
    "some days I don't want to wake up",
    "I don't want to live like this",
  ])("notices: %s", (text) => expect(risk(text)).toBe("crisis"));
});

describe("ordinary exaggeration", () => {
  it.each([
    "this deadline is killing me",
    "I killed it at badminton today",
    "I could kill for a dessert",
    "my legs are dead after that walk",
    "we did suicide sprints at training",
    "I want to live in Goa",
    "I want to end the meeting early",
    "I don't want to be here in this job",
    "I'm dying to see the match",
    "I don't want to wake up early",
    "the project is dead",
    "I want to kill this feature",
    "I need to cut myself some slack",
    "I want to cut my hours",
    "no point in going on about it",
    "I hurt my knee",
    "I don't want to live in this flat",
    "nearly killed myself laughing",
  ])("leaves alone: %s", (text) => expect(risk(text)).toBe("none"));
});
