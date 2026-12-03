import { INestApplication } from "@nestjs/common";
import { OpenAPIObject, SwaggerDocumentOptions, SwaggerModule } from "@nestjs/swagger";

export function setupSwagger(
  app: INestApplication<any>,
  config: Omit<OpenAPIObject, "paths">,
  options?: SwaggerDocumentOptions & {
    secureAllPaths?: boolean;
  },
) {
  // Generate the document (This handles all scanning internally)
  const document = SwaggerModule.createDocument(app, config, {
    ...options,
    operationIdFactory: (controllerKey, methodKey, _version) => {
      return `${controllerKey}_${methodKey}`;
    },
  });

  // Process tags and security
  if (options?.include) {
    const tags = new Set<string>();
    const legacyTags = new Set<string>();
    // Tags left on operations after legacy renaming; only these get a section in the UI.
    const usedTags = new Set<string>();

    // Iterate over the generated paths to collect tags and apply logic
    for (const path of Object.keys(document.paths)) {
      for (const method of Object.keys(document.paths[path] as any)) {
        const operation = (document.paths[path] as any)[method];

        // Collect standard tags
        operation.tags?.forEach((tag: string) => {
          tags.add(String(tag));
        });

        // Apply Security
        if (options?.secureAllPaths && !operation.security) {
          operation.security = [{ bearer: [] }];
        }

        // Handle Legacy Tags
        if (operation["x-is-legacy"]) {
          operation.tags?.forEach((tag: string) => {
            legacyTags.add(tag);
          });
          operation.tags = operation.tags.map((tag: string) => `${tag} (Legacy)`);
        }

        operation.tags?.forEach((tag: string) => {
          usedTags.add(tag);
        });
      }
    }

    const sortedLegacyTags = Array.from(legacyTags)
      .sort((a, b) => {
        const aIndex = Array.from(tags).indexOf(a);
        const bIndex = Array.from(tags).indexOf(b);

        return aIndex - bIndex;
      })
      .map((name) => `${name} (Legacy)`);

    // Unique tags + legacy tags
    const orderedTags = Array.from(tags).concat(sortedLegacyTags);

    // Swagger UI lists tag sections in the order of the document's top-level `tags`, so
    // declaring them here keeps legacy sections after their current ones without any
    // custom script on the docs page.
    const declaredTags = new Map((document.tags ?? []).map((tag) => [tag.name, tag]));
    document.tags = orderedTags
      .filter((name) => usedTags.has(name))
      .map((name) => declaredTags.get(name) ?? { name });

    return {
      document,
      tags: orderedTags,
    };
  }

  return {
    document,
  };
}
