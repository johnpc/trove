/** One tool: its words, its input schema as JSON Schema, and a `call` that
 * checks the arguments (a bad call fails in words, naming the argument) before
 * running the handler. */
import type { z } from 'zod/v4';
import { inputSchema, type JsonLike } from './schemas';
import type { Ctx } from './tools';

export interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, JsonLike>;
  /** Checks the arguments against the schema (throws on a bad call), then runs. */
  call(ctx: Ctx, raw: JsonLike | undefined): Promise<string>;
}

export function tool<S extends z.ZodObject>(
  name: string,
  title: string,
  description: string,
  schema: S,
  run: (ctx: Ctx, args: z.output<S>) => Promise<string>,
): Tool {
  return {
    name,
    title,
    description,
    inputSchema: inputSchema(schema),
    call: (ctx, raw) => {
      const parsed = schema.safeParse(raw ?? {});
      if (!parsed.success)
        throw new Error(
          `Bad arguments for ${name}: ` +
            parsed.error.issues
              .map((i) => `${i.path.join('.') || '(root)'} ${i.message}`)
              .join('; '),
        );
      return run(ctx, parsed.data);
    },
  };
}
