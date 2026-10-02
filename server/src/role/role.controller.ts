import { RequirePermission } from "@libs/common/decorators";
import { ServerPermission } from "@libs/common/enums";
import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { JwtAuthGuard, ServerPermissionGuard } from "src/auth/guards";
import { CreateRoleDto, UpdateRoleDto } from "./dto";
import { RoleService } from "./role.service";

@ApiTags("Roles")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ServerPermissionGuard)
@Controller("servers/:serverId/roles")
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  // POST /api/servers/:serverId/roles
  @ApiOperation({ summary: "Create a new role" })
  @ApiParam({ name: "serverId", type: String })
  @ApiBody({ type: CreateRoleDto })
  @RequirePermission(ServerPermission.MANAGE_SERVER)
  @Post()
  create(@Param("serverId") serverId: string, @Body() dto: CreateRoleDto) {
    return this.roleService.create(serverId, dto);
  }

  // GET /api/servers/:serverId/roles
  @ApiOperation({ summary: "List all roles in a server" })
  @ApiParam({ name: "serverId", type: String })
  @ApiResponse({
    status: 200,
    description: "List of roles in the server",
  })
  @Get()
  findAll(@Param("serverId") serverId: string) {
    return this.roleService.findAll(serverId);
  }

  // PATCH /api/servers/:serverId/roles/:roleId
  @ApiOperation({ summary: "Update a role" })
  @ApiParam({ name: "serverId", type: String })
  @ApiParam({ name: "roleId", type: String })
  @ApiBody({ type: UpdateRoleDto })
  @RequirePermission(ServerPermission.MANAGE_SERVER)
  @Patch(":roleId")
  update(
    @Param("serverId") serverId: string,
    @Param("roleId") roleId: string,
    @Body() dto: UpdateRoleDto,
  ) {
    return this.roleService.update(serverId, roleId, dto);
  }

  // DELETE /api/servers/:serverId/roles/:roleId
  @ApiOperation({ summary: "Delete a role" })
  @ApiParam({ name: "serverId", type: String })
  @ApiParam({ name: "roleId", type: String })
  @ApiResponse({
    status: 200,
    description: "Role deleted successfully",
  })
  @RequirePermission(ServerPermission.MANAGE_SERVER)
  @Delete(":roleId")
  remove(@Param("serverId") serverId: string, @Param("roleId") roleId: string) {
    return this.roleService.remove(serverId, roleId);
  }
}
