
namespace CRM.AlMohtaref.Application.Features.Courses.Dtos;

public class TrackDto
{
    public Guid Id { get; set; }
    public string TrackName { get; set; }
    public TrackDto( Guid id, string trackName)
    {    
        Id = id;
        this.TrackName = trackName;
  
    }
}
