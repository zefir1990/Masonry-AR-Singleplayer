import { Clock, RandomSource, UuidSource } from "../../src/singleplayer/singleplayerEnvironment.js"

export class FakeClock implements Clock {
    private currentMilliseconds: number

    constructor(initialMilliseconds: number = 1000) {
        this.currentMilliseconds = initialMilliseconds
    }

    public nowMilliseconds(): number {
        return this.currentMilliseconds
    }

    public advance(milliseconds: number): void {
        this.currentMilliseconds += milliseconds
    }
}

export class SequenceRandomSource implements RandomSource {
    private readonly values: number[]
    private index = 0

    constructor(values: number[]) {
        if (values.length === 0) {
            throw new Error("SequenceRandomSource requires at least one value")
        }
        this.values = values
    }

    public next(): number {
        const value = this.values[this.index % this.values.length]
        this.index += 1
        return value
    }
}

export class SequenceUuidSource implements UuidSource {
    private counter = 0

    public nextUuid(): string {
        const suffix = this.counter.toString().padStart(12, "0")
        this.counter += 1
        return `00000000-0000-4000-8000-${suffix}`
    }
}
