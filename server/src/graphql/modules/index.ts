export { sharedModule } from "./shared/shared.module.ts";
export { userModule } from "./user/user.module.ts";
export { postModule } from "./post/post.module.ts";
export { commentModule } from "./comment/comment.module.ts";

import { sharedModule } from "./shared/shared.module.ts";
import { userModule } from "./user/user.module.ts";
import { postModule } from "./post/post.module.ts";
import { commentModule } from "./comment/comment.module.ts";

/** All GraphQL modules composed by both the server and the schema emitter. */
export const graphqlModules = [sharedModule, userModule, postModule, commentModule];
