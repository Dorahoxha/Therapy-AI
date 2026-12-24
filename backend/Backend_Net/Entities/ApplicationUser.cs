using Backend_Net.Entities;
using Backend_Net.Enums;
using Microsoft.AspNetCore.Identity;
using System.ComponentModel.DataAnnotations;

namespace Backend_Net.Entities
{

    public class ApplicationUser : IdentityUser<int>
    {
        /// <summary>
        /// Creates a new instance of the <see cref="ApplicationUser"/> object.
        /// </summary>
        public ApplicationUser()
        {
            FirstName = String.Empty;
            LastName = String.Empty;
            UserRoles = new HashSet<UserRole>();
        }
        /// <summary>
        /// Added this property for profile pictures
        /// </summary>
        public string? ProfilePicture { get; set; }


        /// <summary>
        ///  First name of the user     
        /// </summary>
        public string FirstName { get; set; }
        /// <summary>
        ///  Last name of the user
        /// </summary>
        public string LastName { get; set; }
        /// <summary>
        ///  Full name of the user
        /// </summary>
        public string FullName => FirstName + " " + LastName;


        ///<summary>
        /// Shows when the user was created
        ///</summary>
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;


        ///<summary>
        /// Shows when the user was last logged in
        ///</summary>
        public DateTime? LastLogin { get; set; }


        /// <summary>
        /// Shows if the current user is active
        /// </summary>
        /// 
        public string Phone { get; set; } = "0000000000";
        public bool IsActive { get; set; }


        // Contact info (overrides IdentityUser.PhoneNumber)
        public override string PhoneNumber { get; set; } = "0000000000";

        // Organization info  , me vone mund ta shtojme me nje dropdown 
        public int? FacultyId { get; set; }
        public Facility? Facility { get; set; }
        public UserType UserType { get; set; } = UserType.Patient;

        public ICollection<Notification> Notifications { get; set; } = new List<Notification>();

        /// <summary>
        /// This is token is created and stored in the AspNetUsers table , so when we need to create a new token we know that this tokens are from this server 
        /// </summary>
        public string? RefreshToken { get; set; }
        public DateTime RefreshTokenExpirationDateTime { get; set; }

        /// <summary>Set after an admin creates the account or resets the password: the user must choose a new password first.</summary>
        public bool MustChangePassword { get; set; }


        /// <summary>
        /// Gets or sets the UTC date time when the entity was first created.
        /// </summary>
        public DateTime CreatedOnUtc { get; set; }
        /// <summary>
        /// Gets or sets the UTC date time when the entity was last updated.
        /// </summary>
        public DateTime? UpdatedOnUtc { get; set; }
        /// <summary>
        /// Gets or sets the Id of the user that last updated this entity.
        /// </summary>
        public int? UpdatedById { get; set; }
        /// <summary>
        /// Gets or sets the user that last updated this entity.
        /// </summary>
        public virtual ApplicationUser? UpdatedBy { get; set; }
        /// <summary>
        /// Gets or sets the UTC date time when the entity was deleted.
        /// </summary>
        public DateTime? DeletedOnUtc { get; set; }
        /// <summary>
        /// Gets or sets the Id of the user that deleted this entity.
        /// </summary>
        public int? DeletedById { get; set; }
        /// <summary>
        /// Gets or sets the user that deleted this entity.
        /// </summary>
        public virtual ApplicationUser? DeletedBy { get; set; } = null!;
        /// <summary>
        /// Object of the role
        /// </summary>
        public ICollection<UserRole> UserRoles { get; set; }
        /// <summary>
        /// User claims
        /// </summary>
        public ICollection<UserClaim> UserClaims { get; set; }
    }
}
