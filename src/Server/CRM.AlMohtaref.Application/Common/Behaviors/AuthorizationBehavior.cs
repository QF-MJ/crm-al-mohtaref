using System;
using System.Reflection;
using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;
using System.Linq;
using CRM.AlMohtaref.Application.Interfaces.Services;

namespace CRM.AlMohtaref.Application.Common.Behaviors;

public class AuthorizationBehavior<TRequest, TResponse> : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    private readonly ICurrentUserService _currentUser;

    public AuthorizationBehavior(ICurrentUserService currentUser)
        => _currentUser = currentUser;

    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        var attributes = request.GetType()
            .GetCustomAttributes<AuthorizePermissionsAttribute>(inherit: true)
            .ToList();

        if (attributes.Count == 0)
            return await next();
        
        if (_currentUser.IsSystem)
            return await next();

        if (!_currentUser.IsAuthenticated)
            throw new UnauthorizedException("ليس لديك صلاحية لتنفيذ هذا الإجراء");

        var userPermissions = _currentUser.Permissions;

        if (userPermissions == null)
            throw new ForbiddenException("ليس لديك صلاحية لتنفيذ هذا الإجراء");

        bool allowed = attributes.Any(attribute =>
           userPermissions.Any(p =>
               p.Role.Equals(attribute.Role) &&
               p.Department.Name.Equals(attribute.Department, StringComparison.OrdinalIgnoreCase)));

        if (!allowed)
            throw new ForbiddenException("ليس لديك صلاحية لتنفيذ هذا الإجراء");

        return await next();
    }
}
