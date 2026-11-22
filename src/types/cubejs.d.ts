declare module 'cubejs' {
  class Cube {
    constructor();
    static initSolver(): void;
    static scramble(): string;
    static fromString(str: string): Cube;
    move(algorithm: string): void;
    solve(): string;
    isSolved(): boolean;
    asString(): string;
    clone(): Cube;
  }
  export default Cube;
}
