import { GetUser } from "@libs/common/decorators";
import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "src/auth/guards";
import { SetInitialInterestsDto, UpdateUserDto } from "./dto";
import { UsersService } from "./users.service";

@ApiTags("users")
@ApiBearerAuth()
@Controller("users")
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly userService: UsersService) {}

  @ApiOperation({
    summary: "Set onboarding interests",
    description:
      "Saves selected onboarding topics and triggers background vector initialization for feed personalization.",
  })
  @ApiBody({ type: SetInitialInterestsDto })
  @ApiResponse({
    status: 201,
    description: "Interests submitted and personalization process started",
    schema: {
      type: "object",
      properties: {
        status: { type: "string", example: "success" },
        message: {
          type: "string",
          example: "Feed is being personalized",
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: "Invalid topics payload" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @Post("onboarding/interests")
  async setInitialInterests(@GetUser("id") userID: string, @Body() dto: SetInitialInterestsDto) {
    // Fire off the background job to the Python worker
    await this.userService.triggerVectorInitialization(userID, dto.topics);
    return { status: "success", message: "Feed is being personalized" };
  }

  @ApiOperation({ summary: "Get current user profile" })
  @ApiResponse({ status: 200, description: "User profile returned" })
  @Get("me")
  async getMe(@GetUser("id") userID: string) {
    return this.userService.getMe(userID);
  }

  @ApiOperation({ summary: "Get posts authored by the current user" })
  @ApiResponse({ status: 200, description: "Current user's posts returned" })
  @Get("me/posts")
  async getMyPosts(@GetUser("id") userID: string) {
    return this.userService.getMyPosts(userID);
  }

  @ApiOperation({ summary: "Update current user profile" })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: "User profile updated" })
  @Patch("me")
  async updateMe(@GetUser("id") userID: string, @Body() dto: UpdateUserDto) {
    return this.userService.updateMe(userID, dto);
  }

  @ApiOperation({ summary: "Get posts authored by a user" })
  @ApiResponse({ status: 200, description: "User posts returned" })
  @Get(":id/posts")
  async getUserPosts(@GetUser("id") viewerID: string, @Param("id") id: string) {
    return this.userService.getUserPosts(id, viewerID);
  }

  @ApiOperation({ summary: "Get user profile by ID" })
  @ApiResponse({ status: 200, description: "User profile returned" })
  @Get(":id")
  async getUserById(@GetUser("id") viewerID: string, @Param("id") id: string) {
    return this.userService.getUserById(id, viewerID);
  }
}
