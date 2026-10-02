import { RequirePermission } from "@libs/common/decorators";
import { ServerPermission } from "@libs/common/enums";
import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard, ServerPermissionGuard } from "src/auth/guards";
import { RoleService } from "./role.service";
import { CreateRoleDto, UpdateRoleDto } from "./dto";

@ApiTags("Roles")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ServerPermissionGuard)
@Controller("servers/:serverId/roles")
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @ApiOperation({ summary: "Create a new role" })
  @RequirePermission(ServerPermission.MANAGE_SERVER)
  @Post()
  create(@Param("serverId") serverId: string, @Body() dto: CreateRoleDto) {
    return this.roleService.create(serverId, dto);
  }

  @ApiOperation({ summary: "List all roles in a server" })
  @Get()
  findAll(@Param("serverId") serverId: string) {
    return this.roleService.findAll(serverId);
  }

  @ApiOperation({ summary: "Update a role" })
  @RequirePermission(ServerPermission.MANAGE_SERVER)
  @Patch(":roleId")
  update(
    @Param("serverId") serverId: string,
    @Param("roleId") roleId: string,
    @Body() dto: UpdateRoleDto,
  ) {
    return this.roleService.update(serverId, roleId, dto);
  }

  @ApiOperation({ summary: "Delete a role" })
  @RequirePermission(ServerPermission.MANAGE_SERVER)
  @Delete(":roleId")
  remove(@Param("serverId") serverId: string, @Param("roleId") roleId: string) {
    return this.roleService.remove(serverId, roleId);
  }
}
