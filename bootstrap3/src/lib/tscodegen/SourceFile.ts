import {CodeFiles, Codegen} from "minicodegen"

export abstract class SourceFile {
  cg = Codegen()

  constructor(public filename: string) {}
  
  abstract generate(): void;

  print(text: string): void {
    this.cg.print(text)
  }

  println(text?: string): void {
    this.cg.println(text)
  }

  block(startText: string, endText: string, indented: () => void): void {
    this.cg.block(startText, endText, indented)
  }

  p(text?: string): void {
    this.println(text)
  }

  b(startText: string, endText: string, indented: () => void): void {
    this.block(startText, endText, indented)
  }
}

  
